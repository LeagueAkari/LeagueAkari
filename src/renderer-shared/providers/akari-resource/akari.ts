import braveryIcon from '@renderer-shared/assets/champions/bravery-circle.png?inline'
import { i18next } from '@renderer-shared/i18n'
import { useAppCommonStore } from '@renderer-shared/shards/app-common/store'
import { useExtraAssetsStore } from '@renderer-shared/shards/extra-assets/store'
import { championBaseSplashUri } from '@renderer-shared/shards/league-client/game-data-assets'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { gtimgUrl, isGtimgUrl } from '@shared/shards/extra-assets'
import { lcuUrl } from '@shared/shards/league-client'
import { computed } from 'vue'

import type {
  AkariResourceProviderValue,
  AugmentDisplayResource,
  AugmentRarity,
  ItemInlineResource,
  MapNameContext
} from './types'

const AKARI_PREFIX = 'akari://'
const AKARI_LEAGUE_CLIENT_HOST = 'league-client'
const PROTOCOL_RE =
  /^(?:akari:|https?:|image:|data:|blob:|file:|ftp:|mailto:|tel:|javascript:|about:)/

function normalizeLcuPath(path: string) {
  const normalized = path.trim()
  return normalized.startsWith('/') ? normalized : `/${normalized}`
}

export function createAkariResourceProvider(): AkariResourceProviderValue {
  const app = useAppCommonStore()
  const extra = useExtraAssetsStore()
  const leagueClient = useLeagueClientStore()

  const assets = {
    resolve(source: string) {
      const normalizedSource = source.trim()

      if (!extra.gtimg.enabled && isGtimgUrl(normalizedSource)) {
        return null
      }

      if (!normalizedSource) {
        return null
      }

      if (!PROTOCOL_RE.test(normalizedSource)) {
        if (!leagueClient.isConnected) {
          return null
        }

        return `akari://league-client${normalizeLcuPath(normalizedSource)}`
      } else if (normalizedSource.startsWith(AKARI_PREFIX)) {
        let url: URL

        try {
          url = new URL(normalizedSource)
        } catch {
          return null
        }

        if (url.host !== AKARI_LEAGUE_CLIENT_HOST) {
          return null
        }

        if (!leagueClient.isConnected) {
          return null
        }

        return `akari://league-client${normalizeLcuPath(`${url.pathname}${url.search}${url.hash}`)}`
      }

      return normalizedSource
    }
  }

  const itemInline = (id: number): ItemInlineResource | null => {
    const item = leagueClient.gameData.items[id]

    if (!item?.name || !item.iconPath) {
      const fallback = extra.guideCatalogs.items[id]
      return fallback?.name && fallback.iconPath
        ? { id, name: fallback.name, iconPath: fallback.iconPath }
        : null
    }

    return {
      id,
      name: item.name,
      iconPath: item.iconPath
    }
  }

  const augmentName = (id: number) => {
    const augment = extra.kiwiAugmentsMap[id]

    return (
      leagueClient.gameData.augments[id]?.nameTRA?.trim() ||
      augment?.name_cn ||
      augment?.name_en ||
      id.toString()
    )
  }

  const augmentTooltipHtml = (id: number) => {
    if (app.settings.locale !== 'zh-CN') {
      return undefined
    }

    return extra.kiwiAugmentsMap?.[id]?.tooltip || undefined
  }

  const augmentRarities = computed(() => {
    const rarities = new Map<number, AugmentRarity>()

    for (const augment of Object.values(extra.kiwiAugmentsMap)) {
      if (augment.level) {
        rarities.set(augment.augmentID, augment.level)
      }
    }

    for (const augment of Object.values(leagueClient.gameData.augments)) {
      rarities.set(augment.id, augment.rarity)
    }

    return rarities
  })

  return {
    runtime: {
      get locale() {
        return app.settings.locale
      },

      get colorMode() {
        return app.colorTheme
      }
    },

    assets,

    champions: {
      get ids() {
        return Object.keys({ ...extra.heroListMap, ...leagueClient.gameData.champions })
          .map(Number)
          .filter((id) => id > 0 && id < 60000)
      },

      roles(id: number) {
        return (
          extra.classicHeroesMap[id]?.roles ??
          extra.heroListMap[id]?.roles ??
          leagueClient.gameData.champions[id]?.roles ??
          []
        )
      },

      name(id: number) {
        if (id >= 60000) {
          return extra.classicHeroesMap[id]?.name ?? String(id)
        }
        if (id === -3) {
          return i18next.t('champions.bravery', { ns: 'common' })
        }

        if (id === -1) {
          return (
            leagueClient.gameData.champions[id]?.name ||
            i18next.t('champions.dummy', { ns: 'common' })
          )
        }

        return (
          leagueClient.gameData.champions[id]?.name || extra.heroListMap[id]?.name || id.toString()
        )
      },

      icon(id: number) {
        if (id >= 60000) {
          const hero = extra.classicHeroesMap[id]
          return hero ? { id, iconPath: hero.portrait } : null
        }

        if (id === -3) {
          return {
            id,
            iconPath: braveryIcon
          }
        }

        const gtimgHero = extra.heroListMap[id]

        if (!leagueClient.isConnected && gtimgHero?.alias) {
          return {
            id,
            iconPath: gtimgUrl.championIcon(gtimgHero.alias)
          }
        }

        return {
          id,
          iconPath: lcuUrl.championIcon(id)
        }
      },

      baseSplash(id: number) {
        const champion = leagueClient.gameData.champions[id]

        if (!champion) {
          return extra.heroListMap[id] ? gtimgUrl.championSplash(id) : null
        }

        return championBaseSplashUri(champion.alias)
      },

      searchKeywords(id: number) {
        const classic = extra.classicHeroesMap[id]
        if (classic) {
          return [classic.name, classic.title, classic.alias, classic.baseAlias]
        }

        const hero = extra.heroListMap[id]
        const keywords = hero?.keywords.split(',') ?? []
        const alias = leagueClient.gameData.champions[id]?.alias || hero?.alias
        if (alias && !keywords.includes(alias)) {
          keywords.push(alias)
        }

        return keywords
      },

      aramBalance(id: number) {
        return extra.opggAramBalanceMap[id] ?? null
      }
    },

    queues: {
      name(id: number) {
        return leagueClient.gameData.queues[id]?.name || id.toString()
      }
    },

    maps: {
      name(id: number, context?: MapNameContext) {
        const mutators = leagueClient.gameData.gameModeMutators[id]

        if (!mutators) {
          return leagueClient.gameData.maps[id]?.name || id.toString()
        }

        const mutator = mutators.Mutators.find((m) =>
          context?.gameModeMutators?.some(
            (g) => m.Mutator.ExpandedMutator.toLowerCase() === g.toLowerCase()
          )
        )

        return mutator?.MapNameOverride || mutators.MapNameBase
      }
    },

    items: {
      display(id: number) {
        const item = leagueClient.gameData.items[id]

        if (!item?.name || !item.iconPath || typeof item.description !== 'string') {
          const fallback = extra.guideCatalogs.items[id]
          return fallback?.name && fallback.iconPath
            ? {
                id,
                name: fallback.name,
                iconPath: fallback.iconPath,
                descriptionHtml: fallback.description,
                price: fallback.price,
                totalPrice: fallback.totalPrice,
                from: fallback.from.map(itemInline).filter((v) => v !== null),
                to: fallback.to.map(itemInline).filter((v) => v !== null)
              }
            : null
        }

        return {
          id,
          name: item.name,
          iconPath: item.iconPath,
          descriptionHtml: item.description,
          price: item.price,
          totalPrice: item.priceTotal,
          from: item.from.map(itemInline).filter((v) => v !== null),
          to: item.to.map(itemInline).filter((v) => v !== null)
        }
      }
    },

    perks: {
      name(id: number) {
        return (
          leagueClient.gameData.perks[id]?.name ||
          extra.guideCatalogs.perks[id]?.name ||
          id.toString()
        )
      },

      display(id: number) {
        const perk = leagueClient.gameData.perks[id]

        if (!perk?.name || !perk.iconPath || typeof perk.longDesc !== 'string') {
          const fallback = extra.guideCatalogs.perks[id]
          return fallback?.name && fallback.iconPath
            ? {
                id,
                name: fallback.name,
                iconPath: fallback.iconPath,
                longDescriptionHtml: fallback.description,
                endOfGameStatDescriptions: []
              }
            : null
        }

        return {
          id,
          name: perk.name,
          iconPath: perk.iconPath,
          longDescriptionHtml: perk.longDesc,
          endOfGameStatDescriptions: perk.endOfGameStatDescs || []
        }
      }
    },

    perkStyles: {
      display(id: number) {
        const style = leagueClient.gameData.perkstyles.styles[id]

        if (!style?.name || !style.iconPath || typeof style.tooltip !== 'string') {
          const fallback = extra.guideCatalogs.perks[id]
          return fallback?.name && fallback.iconPath
            ? {
                id,
                name: fallback.name,
                iconPath: fallback.iconPath,
                tooltip: fallback.description
              }
            : null
        }

        return {
          id,
          name: style.name,
          iconPath: style.iconPath,
          tooltip: style.tooltip
        }
      }
    },

    summonerSpells: {
      name(id: number) {
        return (
          leagueClient.gameData.summonerSpells[id]?.name ||
          extra.guideCatalogs.spells[id]?.name ||
          id.toString()
        )
      },

      display(id: number) {
        const spell = leagueClient.gameData.summonerSpells[id]

        if (!spell?.name || !spell.iconPath || typeof spell.description !== 'string') {
          const fallback = extra.guideCatalogs.spells[id]
          return fallback?.name && fallback.iconPath ? { ...fallback } : null
        }

        return {
          id,
          name: spell.name,
          iconPath: spell.iconPath,
          description: spell.description,
          cooldown: spell.cooldown,
          summonerLevel: spell.summonerLevel
        }
      }
    },

    augments: {
      get rarities() {
        return augmentRarities.value
      },

      name: augmentName,

      display(id: number): AugmentDisplayResource | null {
        const augment = leagueClient.gameData.augments[id]
        const gtimgAugment = extra.kiwiAugmentsMap[id]

        if (augment?.nameTRA && augment.augmentSmallIconPath && augment.rarity) {
          return {
            id,
            name: augmentName(id),
            iconPath: augment.augmentSmallIconPath,
            rarity: augment.rarity,
            tooltipHtml: augmentTooltipHtml(id)
          }
        }

        if (!gtimgAugment?.name_cn || !gtimgAugment.small_Icon || !gtimgAugment.level) return null

        return {
          id,
          name: gtimgAugment.name_cn || gtimgAugment.name_en,
          iconPath: gtimgAugment.small_Icon,
          rarity: gtimgAugment.level as AugmentRarity,
          tooltipHtml:
            app.settings.locale === 'zh-CN' ? gtimgAugment.tooltip || undefined : undefined
        }
      }
    }
  }
}
