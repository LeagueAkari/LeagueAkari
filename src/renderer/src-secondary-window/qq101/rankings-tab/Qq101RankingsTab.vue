<template>
  <div class="qq101-view relative flex min-h-0 flex-1 flex-col px-2 pt-1 pb-2">
    <Qq101RankingsFilters
      class="mb-1"
      :preferences="preferences"
      :patches="patches"
      v-model:board="board"
      v-model:role="role"
      v-model:item-type="itemType"
      v-model:rarity="rarity"
      :pair-query="pairQuery"
      @query-pairs="emit('queryPairs', $event)"
      @change="emit('change', $event)"
    />
    <div
      v-if="preferences.mode === 'classic' && classicLanes.status === 'error'"
      class="mb-2 text-xs"
    >
      {{ t('qq101.classicLanesFailed') }}
    </div>
    <div class="relative flex min-h-0 flex-1 flex-col" :aria-busy="loading">
      <RankingTable
        v-if="displayOverview && !error"
        :key="`${preferences.mode}:${activeBoard}`"
        :rows="rows"
        :mode="preferences.mode"
        :board="activeBoard"
        :loading="loading"
        :classic-lanes="classicLanes.status === 'ready' ? classicLanes.data.champions : []"
        @open="(kind, id) => emit('open', kind, id)"
        @champion="(id, position) => emit('champion', id, position)"
      />
      <div v-else class="absolute inset-0 z-10 flex items-center justify-center p-4">
        <div v-if="loading" class="flex flex-col items-center gap-3 text-center" role="status">
          <NSpin size="large" />
          <div class="text-la-fg/65 text-sm">{{ t('qq101.loading') }}</div>
        </div>
        <SectionRequestStatus
          v-else
          class="items-center text-center"
          :status="error ? 'error' : 'empty'"
          @retry="emit('refresh')"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { MayhemRarity, MayhemItemType, MayhemKind } from '@shared/data-adapter/qq101/mayhem'
import Qq101RankingsFilters from './Qq101RankingsFilters.vue'
import { useAkariResourceProvider } from '@renderer-shared/providers/akari-resource'
import type {
  Qq101ChampionDataOverview,
  Qq101Section,
  RankingBoard
} from '@secondary-window/shards/champion-data/qq101/types'
import type { Qq101AkariData } from '@shared/data-adapter/qq101/protocol'
import type { Qq101PairQuery, Qq101Role } from '@shared/http-api-axios-helper/qq101'
import type { Qq101ChampionDataPreferences } from '@shared/types/champion-data'
import { useTranslation } from 'i18next-vue'
import { NSpin } from 'naive-ui'
import { computed, ref } from 'vue'
import RankingTable from '../RankingTable.vue'
import SectionRequestStatus from '../champion-tab/SectionRequestStatus.vue'
import { projectRankings } from '../rankings'

const {
  preferences,
  loadedPreferences,
  overview,
  patches,
  loading,
  error,
  pairQuery,
  classicLanes = { status: 'idle' }
} = defineProps<{
  classicLanes?: Qq101Section<Qq101AkariData<'lanes'>>
  preferences: Qq101ChampionDataPreferences
  loadedPreferences: Qq101ChampionDataPreferences | null
  overview: Qq101ChampionDataOverview | null
  patches: string[]
  loading: boolean
  error: string | null
  pairQuery: Qq101PairQuery
}>()

const emit = defineEmits<{
  change: [update: Partial<Qq101ChampionDataPreferences>]
  refresh: []
  open: [kind: MayhemKind, id: number]
  champion: [id: number, position?: string]
  queryPairs: [query: Qq101PairQuery]
}>()

const { t } = useTranslation()
const resources = useAkariResourceProvider()
const board = defineModel<RankingBoard>('board', { required: true })
const role = ref<Qq101Role>('all')
const rarity = defineModel<MayhemRarity>('rarity', { default: 'all' })
const itemType = defineModel<MayhemItemType>('itemType', { default: 'all' })
const activeBoard = computed(() => (preferences.mode === 'aram_mayhem' ? board.value : 'champions'))

const displayOverview = computed(() => {
  if (
    (overview?.mode === 'aram_mayhem' && overview.board !== board.value) ||
    !loadedPreferences ||
    loadedPreferences.mode !== preferences.mode ||
    loadedPreferences.position !== preferences.position ||
    loadedPreferences.tier !== preferences.tier ||
    loadedPreferences.patch !== preferences.patch
  ) {
    return null
  }

  return overview
})

const rows = computed(() => projectRankings(displayOverview.value, role.value, resources))
</script>
