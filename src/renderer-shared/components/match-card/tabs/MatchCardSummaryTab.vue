<template>
  <div>
    <div
      class="mb-2 flex justify-end rounded-xs bg-neutral-200 px-2 py-1 dark:bg-neutral-800"
      v-if="basicInfo.isCherrySubteam"
    >
      <div class="flex gap-0.5">
        <div class="mr-1 text-xs text-black/60 dark:text-white/60">
          {{ t('matchCard.teamTable.bans') }}
        </div>
        <ChampionIcon
          v-for="ban in teams.allTeamStats.bans.slice(0, 32)"
          :key="ban.championId"
          :champion-id="ban.championId"
          class="size-4 rounded-xs"
        />
      </div>
    </div>
    <TeamTable
      v-for="team of sortedTeams"
      :key="team.teamIdentifier"
      :team-identifier="team.teamIdentifier"
      :augment-slots="augmentSlots"
      :has-role-bound-items="hasRoleBoundItems"
      class="not-last:mb-2"
    />
  </div>
</template>

<script lang="ts" setup>
import ChampionIcon from '@renderer-shared/components/widgets/ChampionIcon.vue'
import { useTranslation } from 'i18next-vue'
import { computed } from 'vue'

import { useMatchCard } from '../context'
import TeamTable from '../widgets/TeamTable.vue'

const { teams, basicInfo, participants } = useMatchCard()
const { t } = useTranslation()

const augmentSlots = computed(() => {
  const { gameMode } = basicInfo.value

  if (gameMode === 'CHERRY' || gameMode === 'KIWI') {
    return participants.value.some((player) => player.augments[5]) ? 6 : 5
  }

  return 0
})

const hasRoleBoundItems = computed(() => participants.value.some((player) => player.roleBoundItem))

const sortedTeams = computed(() => {
  if (basicInfo.value.isCherrySubteam) {
    return teams.value.teamStatsArr.toSorted((a, b) => {
      return a.subteamPlacement - b.subteamPlacement
    })
  }

  return teams.value.teamStatsArr.toSorted((a, b) => {
    return a.teamIdentifier.localeCompare(b.teamIdentifier)
  })
})
</script>
