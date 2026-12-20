// 2026-12-20 实测。版本榜和详情的百分数统一转为 Akari 的比例值。
const tiers: Record<string, string> = { S: 'T0', A: 'T1', B: 'T2', C: 'T3' }
const rarities = { '-1': null, '1': 'kSilver', '2': 'kGold', '3': 'kPrismatic' } as const

export type MayhemKind = 'champion' | 'augment' | 'item'
export type MayhemItemType = 'all' | 'boots' | 'finished'
export type MayhemRarity = 'all' | NonNullable<(typeof rarities)[keyof typeof rarities]>

export function rows(value: string) {
  return value === '' || value === '-1' ? [] : value.split('#').map((row) => row.split('_'))
}

function ratio(value: string) {
  return Number(value) / 100
}

export function championRanks(value: string) {
  return rows(value).map(([rank, id, tier, winRate, wins, pickRate]) => ({
    id: Number(id),
    rank: Number(rank),
    strengthTier: tiers[tier] ?? tier,
    winRate: ratio(winRate),
    wins: Number(wins),
    pickRate: ratio(pickRate)
  }))
}

export function augmentRanks(value: string) {
  return rows(value)
    .filter(([, id]) => id !== '0')
    .map(([, id, rarity, reliable, winRate, lift, pickRate, sample, coverage], index) => ({
      id: Number(id),
      rank: index + 1,
      rarity: rarities[rarity as keyof typeof rarities],
      reliable: ratio(reliable),
      winRate: ratio(winRate),
      lift: ratio(lift),
      pickRate: ratio(pickRate),
      games: Number(sample),
      coverage: Number(coverage)
    }))
}

export function itemRanks(value: string) {
  return rows(value).map(
    ([rank, id, reliable, winRate, lift, pickRate, sample, coverage, representative]) => ({
      id: Number(id),
      rank: Number(rank),
      reliable: ratio(reliable),
      winRate: ratio(winRate),
      lift: ratio(lift),
      pickRate: ratio(pickRate),
      games: Number(sample),
      coverage: Number(coverage),
      representative: Number(representative)
    })
  )
}

export function championSummary(value: string) {
  return rows(value).map(([id, tier, winRate, wins, pickRate, sample, rank]) => ({
    id: Number(id),
    rank: Number(rank),
    strengthTier: tiers[tier] ?? tier,
    winRate: ratio(winRate),
    wins: Number(wins),
    pickRate: ratio(pickRate),
    games: Number(sample)
  }))
}

export function augmentSummary(value: string) {
  return rows(value).map(([id, rarity, reliable, winRate, lift, pickRate, sample, coverage]) => ({
    id: Number(id),
    rarity: rarities[rarity as keyof typeof rarities],
    reliable: ratio(reliable),
    winRate: ratio(winRate),
    lift: ratio(lift),
    pickRate: ratio(pickRate),
    games: Number(sample),
    coverage: Number(coverage)
  }))
}

export function itemSummary(value: string) {
  return rows(value).map(
    ([id, reliable, winRate, lift, pickRate, sample, coverage, representative]) => ({
      id: Number(id),
      reliable: ratio(reliable),
      winRate: ratio(winRate),
      lift: ratio(lift),
      pickRate: ratio(pickRate),
      games: Number(sample),
      coverage: Number(coverage),
      representative: Number(representative)
    })
  )
}

export function heroAugments(value: string) {
  return rows(value)
    .filter(([, id]) => id !== '0')
    .map(([rank, id, rarity, gain, sample, winRate, lift, reliable, upper, grade]) => ({
      rank: Number(rank),
      augmentId: Number(id),
      rarity: rarities[rarity as keyof typeof rarities],
      gain: Number(gain),
      games: Number(sample),
      winRate: ratio(winRate),
      lift: ratio(lift),
      reliable: ratio(reliable),
      upper: ratio(upper),
      grade
    }))
}

export function heroItems(value: string) {
  return rows(value).map(([id, winRate, ...stats]) => {
    // 带适配度的结果在登场率前多一列。
    const [pickRate, sample, wins] = stats.slice(-4)
    return {
      itemId: Number(id),
      winRate: ratio(winRate),
      pickRate: ratio(pickRate),
      games: Number(sample),
      wins: Number(wins)
    }
  })
}

export function combinations(value: string) {
  return rows(value).map(([ids, rank, winRate, lift, pickRate, sample]) => ({
    ids: ids.split(',').map(Number),
    rank: Number(rank),
    winRate: ratio(winRate),
    lift: ratio(lift),
    pickRate: ratio(pickRate),
    games: Number(sample)
  }))
}

export function partners(value: string) {
  return rows(value).map(([id, rank, winRate, lift, sample]) => ({
    championId: Number(id),
    rank: Number(rank),
    winRate: ratio(winRate),
    lift: ratio(lift),
    games: Number(sample)
  }))
}

export function weapons(value: string) {
  return rows(value).map(([rank, id, sample, wins, winRate, pickRate]) => ({
    itemId: Number(id),
    rank: Number(rank),
    games: Number(sample),
    wins: Number(wins),
    winRate: ratio(winRate),
    pickRate: ratio(pickRate)
  }))
}

export function augmentHeroes(value: string) {
  return rows(value).map(([id, rank, reliable, lift, winRate, base, pickRate, sample, fit]) => ({
    championId: Number(id),
    rank: Number(rank),
    reliable: ratio(reliable),
    lift: ratio(lift),
    winRate: ratio(winRate),
    baseWinRate: ratio(base),
    pickRate: ratio(pickRate),
    games: Number(sample),
    fit: Number(fit)
  }))
}

export function itemHeroes(value: string) {
  return rows(value).map(([id, rank, winRate, ...stats]) => {
    const [pickRate, sample, wins] = stats.slice(-3)
    return {
      championId: Number(id),
      rank: Number(rank),
      winRate: ratio(winRate),
      pickRate: ratio(pickRate),
      games: Number(sample),
      wins: Number(wins)
    }
  })
}

export function timing(value: string) {
  return rows(value).map(([stage, recommend, winRate, reliable, grade, sample, pickRate]) => ({
    stage: Number(stage),
    recommend,
    winRate: ratio(winRate),
    reliable: ratio(reliable),
    grade,
    games: Number(sample),
    pickRate: ratio(pickRate)
  }))
}

export function relatives(value: string) {
  return rows(value).map(([, id, sample, winRate, expected, lift]) => ({
    augmentId: Number(id),
    games: Number(sample),
    winRate: ratio(winRate),
    expected: ratio(expected),
    lift: ratio(lift)
  }))
}

export function confront(value: string) {
  return rows(value).map(([id, sample, winRate, expected, lift, label]) => ({
    augmentId: Number(id),
    games: Number(sample),
    winRate: ratio(winRate),
    expected: ratio(expected),
    lift: ratio(lift),
    label
  }))
}
