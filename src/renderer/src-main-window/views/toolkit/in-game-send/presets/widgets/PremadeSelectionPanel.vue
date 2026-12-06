<template>
  <div v-if="totalCount > 0" class="flex flex-col gap-2 pt-3">
    <div class="flex items-center justify-between">
      <div class="text-la-fg/70 text-xs font-semibold">
        {{ t('premadeTitle', { selected: selectedGroupCount, total: totalGroupCount }) }}
      </div>
      <div class="flex items-center gap-1">
        <NButton
          size="tiny"
          quaternary
          :disabled="totalGroupCount === 0"
          @click="setAllSelected(true)"
        >
          {{ t('selectAll') }}
        </NButton>
        <NButton
          size="tiny"
          quaternary
          :disabled="totalGroupCount === 0"
          @click="setAllSelected(false)"
        >
          {{ t('clear') }}
        </NButton>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-3">
      <div
        v-for="teamView of teams"
        :key="teamView.team.teamIdentifier"
        class="border-la-line/10 bg-la-tint/3 rounded border p-2"
      >
        <div class="mb-1.5 flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 text-xs font-semibold">
            <div
              v-if="teamView.team.indicatorColorClass"
              :class="[
                'size-2.5 shrink-0 rounded-full border border-white/20',
                teamView.team.indicatorColorClass
              ]"
            />
            <span>{{ teamView.team.primaryLabel }}</span>
            <span v-if="teamView.team.secondaryLabel" class="text-la-fg/45 font-normal">
              · {{ teamView.team.secondaryLabel }}
            </span>
            <span class="text-la-fg/45 font-normal">
              ({{ t('groupCount', { count: teamView.groups.length }) }})
            </span>
          </div>

          <NCheckbox
            v-if="teamView.groups.length > 0"
            size="small"
            :checked="isTeamAllSelected(teamView.team.teamIdentifier)"
            :indeterminate="isTeamIndeterminate(teamView.team.teamIdentifier)"
            @update:checked="(value) => setTeamSelected(teamView.team.teamIdentifier, value)"
          >
            <span class="text-la-fg/55 text-[11px]">
              {{ t('selectAll') }}
            </span>
          </NCheckbox>
        </div>

        <div
          v-if="teamView.groups.length === 0"
          class="text-la-fg/40 dark:text-la-fg/35 py-2 text-center text-[11px]"
        >
          {{ t('emptyPremadeGroups') }}
        </div>
        <div v-else class="flex flex-col gap-1.5">
          <div
            v-for="bucket of teamView.groups"
            :key="bucket.key"
            class="hover:bg-la-tint/4 flex cursor-pointer flex-col gap-1 rounded border px-1.5 py-1.5 transition-colors"
            :style="{
              borderColor: colors[bucket.groupLetter]?.foregroundColor + '55'
            }"
            @click.stop="setBucketSelected(bucket.groupIndex, !isBucketSelected(bucket.groupIndex))"
          >
            <div class="flex items-center gap-2" @click.stop>
              <NCheckbox
                size="small"
                :checked="isBucketSelected(bucket.groupIndex)"
                @update:checked="(value) => setBucketSelected(bucket.groupIndex, value)"
              />

              <div
                class="rounded-sm px-1 py-0.5 text-[10px] leading-3 font-semibold"
                :style="{
                  backgroundColor: colors[bucket.groupLetter]?.foregroundColor,
                  color: colors[bucket.groupLetter]?.color
                }"
              >
                {{ t('bucketSize', { count: bucket.players.length }) }}
              </div>
            </div>

            <div class="flex flex-col gap-0.5 pl-6">
              <div
                v-for="player of bucket.players"
                :key="player.puuid"
                class="flex items-center gap-2"
              >
                <ChampionIcon
                  v-if="player.hasChampionSelection"
                  class="size-5 shrink-0"
                  round
                  :champion-id="player.championId"
                />
                <LcuImage
                  v-else
                  class="size-5 shrink-0 rounded-full"
                  :src="profileIconUri(player.profileIconId)"
                />

                <div class="flex min-w-0 flex-1 items-baseline gap-0.5 text-[12px] leading-none">
                  <span class="text-la-fg/85 truncate font-medium">
                    {{ player.gameName }}
                  </span>
                  <span v-if="player.tagLine" class="text-la-fg/50 shrink-0 text-[11px]">
                    #{{ player.tagLine }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import LcuImage from '@renderer-shared/components/LcuImage.vue'
import ChampionIcon from '@renderer-shared/components/widgets/ChampionIcon.vue'
import { profileIconUri } from '@renderer-shared/shards/league-client/game-data-assets'
import { useTranslation } from 'i18next-vue'
import { NButton, NCheckbox } from 'naive-ui'

import type { PremadeSelectionPresetContext } from '../composables/usePresetSelections'

const props = defineProps<{
  selection: PremadeSelectionPresetContext
}>()

const { t } = useTranslation('renderer', { keyPrefix: 'toolkit.inGameSend.presets.selection' })

const {
  totalCount,
  teams,
  selectedGroupCount,
  totalGroupCount,
  colors,
  isBucketSelected,
  setBucketSelected,
  setAllSelected,
  isTeamAllSelected,
  isTeamIndeterminate,
  setTeamSelected
} = props.selection
</script>
