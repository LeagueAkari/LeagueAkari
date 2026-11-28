<template>
  <SettingsSection
    v-if="activeStage || $slots.placeholder"
    class="[&_.settings-section-title]:self-end"
    :title="title"
  >
    <template v-if="activeStage" #headerSuffix>
      <div class="flex max-w-full flex-col items-end gap-2">
        <div
          v-if="activeStage.order !== undefined"
          class="flex max-w-full flex-wrap items-center justify-end gap-1"
        >
          <NButton
            v-for="stage in stages"
            :key="stage.order"
            size="tiny"
            :type="activeStage.order === stage.order ? 'primary' : 'default'"
            :secondary="activeStage.order === stage.order"
            :quaternary="activeStage.order !== stage.order"
            :aria-pressed="activeStage.order === stage.order"
            @click="preferredOrder = stage.order"
          >
            {{ t(`secondaryWindow.itemProgression.${kind}Stage`, { order: stage.order }) }}
          </NButton>
        </div>

        <div class="flex max-w-full flex-wrap items-center justify-end gap-2">
          <NRadioGroup
            :value="kind"
            @update:value="preferredKind = $event"
            size="small"
            :aria-label="t('secondaryWindow.itemProgression.kind')"
          >
            <NFlex :size="12" class="justify-end">
              <NRadio value="single" :disabled="!groups.single.length">
                {{ t('secondaryWindow.itemProgression.single') }}
              </NRadio>
              <NRadio value="combined" :disabled="!groups.combined.length">
                {{ combinedLabel }}
              </NRadio>
            </NFlex>
          </NRadioGroup>
          <slot name="actions" />
          <ExpandButton v-if="activeStage.builds.length > 5" v-model:expanded="expanded" />
        </div>
      </div>
    </template>

    <div v-if="activeStage" class="p-3">
      <RecommendationRow
        v-for="(item, index) in activeStage.builds.slice(0, expanded ? undefined : 5)"
        :key="index"
        :rank="item.rank ?? index + 1"
      >
        <ItemBuildDisplay :item-ids="item.itemIds" />
        <NEllipsis v-if="kind === 'single'" class="min-w-0 flex-1 text-xs">
          {{ resources.items.display(item.itemIds[0])?.name ?? `#${item.itemIds[0]}` }}
        </NEllipsis>
        <template #metrics><slot name="metrics" :item="item" /></template>
      </RecommendationRow>
    </div>
    <slot v-else name="placeholder" />
  </SettingsSection>
</template>

<script setup lang="ts" generic="T extends { itemIds: number[]; rank?: number }">
import SettingsSection from '@renderer-shared/components/settings-navigation/SettingsSection.vue'
import { useAkariResourceProvider } from '@renderer-shared/providers/akari-resource'
import { useTranslation } from 'i18next-vue'
import { NButton, NEllipsis, NFlex, NRadio, NRadioGroup } from 'naive-ui'
import { computed, ref, watch } from 'vue'

import ExpandButton from './ExpandButton.vue'
import ItemBuildDisplay from './ItemBuildDisplay.vue'
import RecommendationRow from './RecommendationRow.vue'

type Stage = { order?: number; builds: T[] }
type Kind = 'single' | 'combined'

const { title, single, combined, combinedLabel } = defineProps<{
  title: string
  single: Stage[]
  combined: Stage[]
  combinedLabel: string
}>()

const { t } = useTranslation()
const resources = useAkariResourceProvider()

const preferredKind = ref<Kind>('single')
const preferredOrder = ref<number | undefined>(4)
const expanded = ref(false)

const groups = computed(() => ({
  single: single.filter((stage) => stage.builds.length),
  combined: combined.filter((stage) => stage.builds.length)
}))

const kind = computed(() => {
  if (groups.value[preferredKind.value].length) {
    return preferredKind.value
  }

  return preferredKind.value === 'single' ? 'combined' : 'single'
})

const stages = computed(() =>
  groups.value[kind.value].toSorted((a, b) => (a.order ?? 0) - (b.order ?? 0))
)
const activeStage = computed(
  () => stages.value.find((stage) => stage.order === preferredOrder.value) ?? stages.value[0]
)

watch([kind, () => activeStage.value?.order], () => {
  expanded.value = false
})
</script>
