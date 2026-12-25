import { useInstance } from '@renderer-shared/shards'
import { LeagueClientRenderer } from '@renderer-shared/shards/league-client'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { LoggerRenderer } from '@renderer-shared/shards/logger'
import type { LcuEvent } from '@shared/types/league-client/event'
import { watch } from 'vue'

import { SELF_HOSTED_LCU_DATA_RENDERER_NAMESPACE } from './context'
import { useSelfHostedLcuDataStore } from './store'

export function watchBlueEssenceUpdate() {
  const leagueClient = useInstance(LeagueClientRenderer)
  const client = useLeagueClientStore()
  const store = useSelfHostedLcuDataStore()
  const logger = useInstance(LoggerRenderer)

  watch(
    [
      () => client.isConnected && client.summoner.me?.puuid,
      () => client.summoner.me?.summonerId,
      () => client.auth?.pid
    ],
    ([puuid], _, onCleanup) => {
      store.setBlueEssence(null)

      if (!puuid) {
        return
      }

      let pending: AbortController | undefined

      const reload = async () => {
        pending?.abort()
        pending = new AbortController()

        const { signal } = pending
        const previous = store.blueEssence

        try {
          const { data } = await leagueClient.api.store.getBlueEssence({ signal })

          if (!signal.aborted && store.blueEssence === previous) {
            store.setBlueEssence(data.lol_blue_essence)
          }
        } catch (error) {
          if (!signal.aborted && store.blueEssence === previous) {
            store.blueEssenceStale = true
            logger.error(
              SELF_HOSTED_LCU_DATA_RENDERER_NAMESPACE,
              'Failed to load blue essence',
              error
            )
          }
        }
      }

      const onWallet = ({ data, eventType }: LcuEvent<{ lol_blue_essence?: number } | null>) => {
        const balance = data?.lol_blue_essence

        if (eventType === 'Delete') {
          pending?.abort()
          store.setBlueEssence(null)
          store.blueEssenceStale = true
        } else if (balance !== undefined && Number.isSafeInteger(balance) && balance >= 0) {
          pending?.abort()
          store.setBlueEssence(balance)
        } else {
          void reload()
        }
      }

      const offWallet = leagueClient.onLcuEventVue('/lol-inventory/v1/wallet', onWallet)
      const offEssence = leagueClient.onLcuEventVue(
        '/lol-inventory/v1/wallet/lol_blue_essence',
        onWallet
      )

      onCleanup(() => {
        pending?.abort()
        offWallet()
        offEssence()
      })

      void reload()
    },
    { immediate: true, flush: 'sync' }
  )
}
