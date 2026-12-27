<template>
  <div class="h-full w-full">
    <NScrollbar class="relative h-full max-w-full">
      <div class="mx-auto flex max-w-200 flex-col gap-6 px-6 pt-4 pb-6">
        <OpenLoot
          setting-id="toolkit.loot-tools.open"
          :connected="client.isLoggedIn"
          :inventory="inventory"
          :loading="loading"
          :disabled="task === 'disenchant'"
          :progress="progress"
          :stopping="stopping"
          @refresh="refresh()"
          @open="start({ type: 'open', options: $event })"
          @stop="stop"
        />
        <DisenchantChampions
          setting-id="toolkit.loot-tools.disenchant"
          :connected="client.isLoggedIn"
          :shards="shards"
          :loading="loading"
          :disabled="task === 'open'"
          :submitting="task === 'disenchant'"
          @disenchant="start({ type: 'disenchant', plan: $event })"
        />
      </div>
    </NScrollbar>
  </div>
</template>

<script setup lang="ts">
import { useActivated } from '@renderer-shared/composables/useActivated'
import { useInstance } from '@renderer-shared/shards'
import { LeagueClientRenderer } from '@renderer-shared/shards/league-client'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import type { PlayerLootMap } from '@shared/types/league-client/loot'
import { useTranslation } from 'i18next-vue'
import { NScrollbar, useMessage } from 'naive-ui'
import { ref, shallowRef, watch } from 'vue'

import DisenchantChampions from './disenchant/DisenchantChampions.vue'
import {
  type ChampionShard,
  type DisenchantPlan,
  championShards,
  disenchant
} from './disenchant/disenchant'
import OpenLoot from './open/OpenLoot.vue'
import { type Inventory, LootCatalog } from './open/catalog'
import { type OpenOptions, type OpenProgress, openLoot } from './open/open'

type LootTask =
  { type: 'open'; options: OpenOptions } | { type: 'disenchant'; plan: DisenchantPlan }

const { t } = useTranslation(undefined, { keyPrefix: 'toolkit.loot' })
const message = useMessage()
const leagueClient = useInstance(LeagueClientRenderer)
const client = useLeagueClientStore()
const active = useActivated()

const inventory = shallowRef<Inventory>()
const shards = shallowRef<ChampionShard[]>()
const task = ref<LootTask['type']>()
const progress = shallowRef<OpenProgress>()
const loading = ref(false)
const stopping = ref(false)
let controller: AbortController | undefined
let catalog: LootCatalog

const refresh = async (snapshot?: PlayerLootMap) => {
  controller?.abort()
  controller = new AbortController()
  const { signal } = controller
  loading.value = true

  let next: Inventory | undefined
  let nextShards: ChampionShard[] | undefined
  try {
    const data = snapshot ?? (await leagueClient.api.loot.getLootMap({ signal })).data
    nextShards = championShards(data)
    next = await catalog.read(Object.values(data), signal)
  } catch {
    next = undefined
  }

  if (!signal.aborted) {
    inventory.value = next
    shards.value = nextShards
    loading.value = false
  }
}

const stop = () => {
  stopping.value = true
  controller?.abort()
}

const start = async (request: LootTask) => {
  if (task.value || loading.value) {
    return
  }

  task.value = request.type
  controller = new AbortController()
  const { signal } = controller
  let status: 'completed' | 'failed' | 'stopped'
  let count: number
  if (request.type === 'open') {
    const summary = await openLoot(catalog, inventory.value!, request.options, signal, (value) => {
      progress.value = value
    })
    status = summary.status
    count = summary.opened
  } else {
    count = request.plan.count
    try {
      await disenchant(leagueClient.api.loot, request.plan, signal)
      status = 'completed'
    } catch {
      status = 'failed'
    }
  }

  if (controller?.signal !== signal) {
    return
  }

  task.value = undefined
  progress.value = undefined
  stopping.value = false

  if (active.value) {
    if (status === 'completed') {
      message.success(() => t(request.type === 'open' ? 'opened' : 'disenchant.success', { count }))
    } else {
      message.warning(() => t(request.type === 'open' ? status : 'disenchant.failed'))
    }
    void refresh()
  }
}

leagueClient.onLcuEventVue<PlayerLootMap>('/lol-loot/v1/player-loot-map', ({ eventType, data }) => {
  if (!active.value || !client.isLoggedIn || task.value) {
    return
  }

  if (eventType === 'Delete') {
    controller?.abort()
    loading.value = false
    inventory.value = undefined
    shards.value = undefined
  } else {
    void refresh(data)
  }
})

watch([active, () => client.isLoggedIn], ([visible, loggedIn], _, onCleanup) => {
  if (!loggedIn) {
    inventory.value = undefined
    shards.value = undefined
    task.value = undefined
    progress.value = undefined
    stopping.value = false
    controller = undefined
    return
  }

  if (!visible) {
    return
  }

  if (!task.value) {
    catalog = new LootCatalog(leagueClient.api.loot, leagueClient.api.gameData)
    void refresh()
  }

  onCleanup(() => {
    controller?.abort()
    loading.value = false
    stopping.value = !!progress.value
  })
})
</script>
