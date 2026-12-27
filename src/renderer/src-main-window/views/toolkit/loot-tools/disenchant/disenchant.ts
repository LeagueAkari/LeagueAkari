import type { LootHttpApi, MassCraftDto } from '@shared/http-api-axios-helper/league-client/loot'
import type { PlayerLootMap } from '@shared/types/league-client/loot'
import chunk from 'lodash/chunk'

export interface ChampionShard {
  id: string
  championId: number
  name: string
  count: number
  owned: boolean
  value: number
  recipeName: string
  lootName: string
}

export function championShards(loot: PlayerLootMap): ChampionShard[] {
  return Object.values(loot)
    .filter(
      (item) =>
        item.type === 'CHAMPION_RENTAL' &&
        item.count > 0 &&
        !item.tags?.split(',').includes('nodisenchant') &&
        item.disenchantRecipeName &&
        item.disenchantLootName === 'CURRENCY_champion'
    )
    .map((item) => ({
      id: item.lootId,
      championId: item.storeItemId,
      name: item.itemDesc || item.localizedName,
      count: item.count,
      owned: item.itemStatus === 'OWNED',
      value: item.disenchantValue,
      recipeName: item.disenchantRecipeName,
      lootName: item.lootName
    }))
}

export function planDisenchant(shards: (ChampionShard & { selected: number })[]) {
  const items: MassCraftDto[] = []
  let count = 0
  let essence = 0

  for (const { recipeName, lootName, value, selected } of shards) {
    if (selected) {
      items.push({ recipeName, lootNames: [lootName], repeat: selected })
      count += selected
      essence += selected * value
    }
  }

  return { items, count, essence }
}

export type DisenchantPlan = ReturnType<typeof planDisenchant>

export async function disenchant(api: LootHttpApi, plan: DisenchantPlan, signal: AbortSignal) {
  const { data } = await api.getMassDisenchantConfig({ signal })
  if (!data.enabled || data.maxLootItemsSizeMassCraft <= 0) {
    throw new Error('Mass disenchant is unavailable')
  }

  // 接口限制的是配方条目数，同一叠碎片用 repeat 表示数量。
  for (const batch of chunk(plan.items, data.maxLootItemsSizeMassCraft)) {
    signal.throwIfAborted()
    await api.craftMass(batch)
  }
}
