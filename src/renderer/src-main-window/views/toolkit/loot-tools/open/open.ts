import { type Container, type Inventory, KEY, type LootCatalog } from './catalog'

export type OpenOptions =
  { mode: 'selected'; quantities: ReadonlyMap<string, number> } | { mode: 'all' }

export interface OpenProgress {
  opened: number
  total: number
}

export interface OpenResult {
  status: 'completed' | 'stopped' | 'failed'
  opened: number
}

export function selectedCount(item: Container, options: OpenOptions) {
  if (options.mode === 'all') {
    return item.count
  }

  return Math.min(item.count, options.quantities.get(item.id) ?? item.count)
}

export function planOpening(inventory: Inventory, options: OpenOptions) {
  const items: Container[] = []
  let remainingKeys = inventory.keys
  let total = 0

  for (const item of inventory.items) {
    const selected = selectedCount(item, options)
    const count = item.needsKey ? Math.min(remainingKeys, selected) : selected
    if (item.needsKey) {
      remainingKeys -= count
    }

    if (count) {
      items.push({ ...item, count })
      total += count
    }
  }

  return { items, total }
}

export async function openLoot(
  catalog: LootCatalog,
  inventory: Inventory,
  options: OpenOptions,
  signal: AbortSignal,
  onProgress: (progress: OpenProgress) => void
): Promise<OpenResult> {
  let opened = 0
  let current = inventory
  while (true) {
    const order = planOpening(current, options)
    if (!order.total) {
      break
    }

    // 只有「开到底」需要根据本轮消耗和掉落计算下一轮库存。
    const pending =
      options.mode === 'all'
        ? new Map(current.stock.map((item) => [item.lootId, { ...item }]))
        : undefined
    const total = opened + order.total
    let hasNewLoot = false

    for (const { id, count, needsKey, recipeName, singleOpen } of order.items) {
      const ingredients = needsKey ? [id, KEY] : [id]
      const batchSize = singleOpen ? 1 : 10
      for (let left = count; left > 0; left -= batchSize) {
        if (signal.aborted) {
          return { status: 'stopped', opened }
        }

        onProgress({ opened, total })

        // 停止只阻止下一批，已提交的开启请求仍需计入结果。
        const repeat = Math.min(left, batchSize)
        let response
        try {
          response = await catalog.api.craftLoot(recipeName, ingredients, repeat)
        } catch {
          return { status: 'failed', opened }
        }

        opened += repeat

        if (pending) {
          for (const id of ingredients) {
            pending.get(id)!.count -= repeat
          }
          for (const { playerLoot, deltaCount } of response.data.added) {
            const id = playerLoot.lootId
            if (id === KEY || playerLoot.type === 'CHEST') {
              hasNewLoot = true
              const count = (pending.get(id)?.count ?? 0) + deltaCount
              pending.set(id, { ...playerLoot, count })
            }
          }
        }
      }
    }

    if (!pending || !hasNewLoot) {
      break
    }

    if (signal.aborted) {
      return { status: 'stopped', opened }
    }

    // 新掉落的钥匙可能让原本缺少材料的宝箱变得可开。
    try {
      current = await catalog.read(pending.values(), signal)
    } catch {
      return { status: signal.aborted ? 'stopped' : 'failed', opened }
    }
  }

  return { status: 'completed', opened }
}
