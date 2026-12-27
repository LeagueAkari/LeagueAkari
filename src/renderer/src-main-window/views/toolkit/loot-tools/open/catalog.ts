import type { GameDataHttpApi } from '@shared/http-api-axios-helper/league-client/game-data'
import type { LootHttpApi } from '@shared/http-api-axios-helper/league-client/loot'
import type { LootRecipe, PlayerLoot } from '@shared/types/league-client/loot'

export const KEY = 'MATERIAL_key'

// 常用物品的归类、显示名称和开启顺序。能否开启由客户端配方决定。
const capsules = new Map<string, string>([
  ['CHEST_128', 'champion'],
  ['CHEST_9', 'glorious'],
  ['CHEST_129', 'glorious'],
  ['CHEST_199', 'glorious']
])

for (let id = 131; id <= 186; id++) {
  capsules.set(`CHEST_${id}`, id <= 144 || id === 185 ? 'basic' : 'glorious')
}

const chests = new Map<string, string>([
  ['CHEST_day_one', 'chest'],
  ['CHEST_new_player', 'chest'],
  ['CHEST_promotion', 'chest'],
  ['CHEST_champion_mastery', 'hextech'],
  ['CHEST_generic', 'hextech'],
  ['CHEST_687', 'mastery'],
  ['CHEST_688', 'superiorMastery'],
  ['CHEST_32', 'championship'],
  ['CHEST_224', 'masterwork']
])

const mysteryIcons = new Map([['CHEST_723', 'mysteryIcon']])

export function containerName(id: string) {
  return capsules.get(id) ?? chests.get(id) ?? mysteryIcons.get(id)
}

const priority = new Map(
  [...capsules.keys(), ...chests.keys(), ...mysteryIcons.keys()].map((id, index) => [id, index])
)

export type LootGroup = 'capsules' | 'chests' | 'mysteryIcons' | 'other'

export interface Container {
  id: string
  label: string
  group: LootGroup
  icon: string
  count: number
  needsKey: boolean
  recipeName: string
  singleOpen: boolean
}

export interface Inventory {
  keys: number
  items: Container[]
  stock: LootItem[]
}

type LootItem = Pick<
  PlayerLoot,
  'type' | 'lootId' | 'count' | 'localizedName' | 'itemDesc' | 'tilePath'
>
type LootApi = Pick<LootHttpApi, 'getInitialItemRecipe' | 'craftLoot'>

function groupFor(id: string, needsKey: boolean): LootGroup {
  if (needsKey) {
    return 'chests'
  }

  if (capsules.has(id)) {
    return 'capsules'
  }

  return mysteryIcons.has(id) ? 'mysteryIcons' : 'other'
}

function lootIcon(item: LootItem, recipe: LootRecipe) {
  const image = [item.tilePath, recipe.imagePath].find((path) =>
    path?.startsWith('/lol-game-data/assets/')
  )
  if (image) {
    return image
  }

  // 旧物品的 /fe/lol-loot 路径只在 LCUX 内可用，改用 LCU 提供的同类资源。
  const capsule = capsules.get(item.lootId)
  if (capsule) {
    return capsule === 'glorious'
      ? '/lol-game-data/assets/ASSETS/Loot/Glorious_Champion_Capsule.png'
      : '/lol-game-data/assets/ASSETS/Loot/Champion_Capsule.png'
  }

  return ''
}

function getOpenRecipe(item: LootItem, recipes: LootRecipe[]) {
  const id = item.lootId
  // 不替玩家选择奖励，也不消耗除物品自身和一把普通钥匙以外的材料。
  if (recipes.length !== 1 || recipes[0].type !== 'OPEN') {
    return
  }

  const { slots, recipeName, singleOpen, contextMenuText } = recipes[0]
  const self = slots.find((s) => s.slotNumber === 0)
  if (slots.length > 2 || self?.quantity !== 1 || !self.lootIds.includes(id)) {
    return
  }

  const needsKey = slots.length === 2
  if (needsKey) {
    const key = slots.find((s) => s.slotNumber === 1)
    if (key?.quantity !== 1) {
      return
    }

    // 缺材料时 LCU 可能返回空的候选列表，获得钥匙后再判断。
    if (!key.lootIds.length) {
      return 'missing-material' as const
    }

    if (!key.lootIds.includes(KEY)) {
      return
    }
  }

  return {
    id,
    recipeName,
    singleOpen,
    needsKey,
    group: groupFor(id, needsKey),
    label: item.localizedName || item.itemDesc || contextMenuText,
    icon: lootIcon(item, recipes[0])
  }
}

export class LootCatalog {
  private readonly recipes = new Map<string, Omit<Container, 'count'>>()
  private assets?: Map<string, { name: string; image: string }>

  constructor(
    readonly api: LootApi,
    private readonly gameData?: Pick<GameDataHttpApi, 'getLoots'>
  ) {}

  private async resolve(item: LootItem, signal: AbortSignal) {
    const id = item.lootId
    let recipe = this.recipes.get(id)
    if (!recipe) {
      const { data } = await this.api.getInitialItemRecipe(id, { signal })
      const resolved = getOpenRecipe(item, data)
      if (!resolved || resolved === 'missing-material') {
        return resolved
      }
      recipe = resolved

      if (!this.assets && this.gameData && !containerName(id) && (!recipe.label || !recipe.icon)) {
        try {
          const { data } = await this.gameData.getLoots({ signal })
          this.assets = new Map(data.LootItems.map((entry) => [entry.id, entry]))
        } catch {
          signal.throwIfAborted()
          this.assets = new Map()
        }
      }

      const asset = this.assets?.get(id)
      recipe.label ||= asset?.name || id
      recipe.icon ||=
        asset?.image || `/lol-game-data/assets/v1/hextech-images/${id.toLowerCase()}.png`
      this.recipes.set(id, recipe)
    }

    return { ...recipe, count: item.count }
  }

  async read(loot: Iterable<LootItem>, signal: AbortSignal): Promise<Inventory> {
    const items: Container[] = []
    const stock: LootItem[] = []
    let keys = 0
    for (const item of loot) {
      if (item.count <= 0) {
        continue
      }

      if (item.lootId === KEY) {
        keys = item.count
        stock.push(item)
      } else if (item.type === 'CHEST') {
        const container = await this.resolve(item, signal)
        if (container) {
          stock.push(item)
          if (container !== 'missing-material') {
            items.push(container)
          }
        }
      }
    }

    return { keys, items: items.sort(byPriority), stock }
  }
}

function byPriority(a: Container, b: Container) {
  return (priority.get(a.id) ?? priority.size) - (priority.get(b.id) ?? priority.size)
}
