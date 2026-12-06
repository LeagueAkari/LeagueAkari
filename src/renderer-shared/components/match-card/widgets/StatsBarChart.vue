<template>
  <div class="w-120">
    <div v-if="title" class="text-center text-sm font-bold">{{ title }}</div>
    <div class="w-120" :style="{ height: `${height}px` }">
      <Bar :data="data" :options="options" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { useAkariResourceProvider } from '@renderer-shared/providers/akari-resource'
import { MatchParticipant } from '@shared/data-adapter/match-history/participants'
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Title,
  Tooltip,
  type ChartData,
  type ChartOptions
} from 'chart.js'
import ChartDataLabels from 'chartjs-plugin-datalabels'
import { useThemeVars } from 'naive-ui'
import { computed } from 'vue'
import { Bar } from 'vue-chartjs'

import { useMatchCard } from '../context'
import { getTeamColor } from '../utils/theme'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend, Title, ChartDataLabels)

const resources = useAkariResourceProvider()
const theme = useThemeVars()

const { title = '', chartData = [] } = defineProps<{
  title?: string

  chartData?: {
    participantId: number
    value: number
  }[]
}>()

const { participants, hidePrivacy } = useMatchCard()

const height = computed(() => {
  return chartData.length * 28
})

const participantMap = computed(() => {
  return participants.value.reduce(
    (acc, p) => {
      acc[p.participantId] = p
      return acc
    },
    {} as Record<number, MatchParticipant>
  )
})

const sortedData = computed(() => {
  return chartData.toSorted((a, b) => {
    const aParticipant = participantMap.value[a.participantId]
    const bParticipant = participantMap.value[b.participantId]

    if (aParticipant.teamIdentifier !== bParticipant.teamIdentifier) {
      return aParticipant.teamIdentifier.localeCompare(bParticipant.teamIdentifier)
    }

    return b.value - a.value
  })
})

const data = computed<ChartData<'bar'>>(() => {
  return {
    labels: sortedData.value.map(
      (p) => `${resources.champions.name(participantMap.value[p.participantId].championId)}`
    ),
    datasets: [
      {
        data: sortedData.value.map((p) => p.value),
        backgroundColor: sortedData.value.map((p) =>
          getTeamColor(participantMap.value[p.participantId].teamIdentifier)
        )
      }
    ]
  }
})

const options = computed<ChartOptions<'bar'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  indexAxis: 'y',
  devicePixelRatio: Math.max(window.devicePixelRatio, 2),
  animation: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: theme.value.popoverColor,
      titleColor: theme.value.textColor1,
      bodyColor: theme.value.textColor2,
      borderColor: theme.value.borderColor,
      borderWidth: 1,
      callbacks: {
        label: (item) => {
          const d = sortedData.value[item.dataIndex]
          const p = participantMap.value[d.participantId]
          const name = hidePrivacy.value
            ? resources.champions.name(p.championId)
            : `${p.gameName}#${p.tagLine}`
          return `${name}: ${d.value}`
        }
      }
    },
    datalabels: {
      display: 'auto',
      color: theme.value.textColor1,
      clamp: true,
      anchor: 'end',
      align: 'end',
      font: {
        weight: 'bold'
      },
      formatter: (value) =>
        typeof value === 'number'
          ? value.toLocaleString('en-US', { maximumFractionDigits: 2 })
          : value
    }
  },
  scales: {
    x: {
      ticks: { color: theme.value.textColor2 },
      grid: { color: theme.value.dividerColor },
      grace: '15%'
    },
    y: {
      ticks: { color: theme.value.textColor2 },
      grid: { color: theme.value.dividerColor }
    }
  }
}))
</script>
