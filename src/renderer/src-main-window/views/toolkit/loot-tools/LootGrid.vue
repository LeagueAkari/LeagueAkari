<template>
  <div class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,7rem),1fr))] gap-2">
    <NPopover
      v-for="item in items"
      :key="item.id"
      trigger="hover"
      :disabled="disabled || item.count === 1"
      :show="editing ? editing === item.id : undefined"
      :delay="220"
      :duration="180"
    >
      <template #trigger>
        <NCheckbox
          class="loot-cell"
          size="small"
          :checked="item.selected === item.count"
          :indeterminate="item.selected > 0 && item.selected < item.count"
          :disabled="disabled"
          :theme-overrides="{ labelPadding: '0', labelLineHeight: '1' }"
          @update:checked="emit('quantity', item, $event ? item.count : 0)"
        >
          <span class="text-la-fg flex flex-col items-center gap-1 text-center text-xs">
            <span class="relative flex h-14 w-full items-center justify-center">
              <slot name="icon" :item="item" />
              <span v-if="item.count > 1" class="count">
                <template v-if="item.selected !== item.count">{{ item.selected }} / </template>
                {{ item.count }}
              </span>
            </span>
            <slot :item="item" />
          </span>
        </NCheckbox>
      </template>
      <div class="mb-1 text-xs font-medium">{{ t('quantity') }}</div>
      <div class="flex w-56 items-center gap-3">
        <NSlider
          class="min-w-0 flex-1"
          :value="item.selected"
          :min="0"
          :max="item.count"
          :tooltip="false"
          @dragstart="editing = item.id"
          @dragend="editing = undefined"
          @update:value="emit('quantity', item, $event)"
        />
        <NInputNumber
          class="w-20! shrink-0"
          size="small"
          :value="item.selected"
          :min="0"
          :max="item.count"
          :validator="Number.isInteger"
          :show-button="false"
          placeholder="0"
          @focus="editing = item.id"
          @blur="editing = undefined"
          @update:value="emit('quantity', item, $event ?? 0)"
        >
          <template #suffix>
            <span class="text-la-fg/60">/ {{ item.count }}</span>
          </template>
        </NInputNumber>
      </div>
    </NPopover>
  </div>
</template>

<script setup lang="ts" generic="T extends { id: string; count: number; selected: number }">
import { useTranslation } from 'i18next-vue'
import { NCheckbox, NInputNumber, NPopover, NSlider } from 'naive-ui'
import { ref } from 'vue'

defineProps<{
  items: T[]
  disabled: boolean
}>()

const emit = defineEmits<{
  quantity: [item: T, count: number]
}>()

const { t } = useTranslation(undefined, { keyPrefix: 'toolkit.loot' })
const editing = ref<string>()
</script>

<style scoped>
@reference '@renderer-shared/assets/css/tailwind.css';

.loot-cell {
  @apply border-la-line/15 bg-la-tint/5 relative min-w-0 rounded-lg border border-solid px-1.5 py-2 transition-colors duration-150;

  &[aria-checked='true'],
  &[aria-checked='mixed'] {
    @apply border-la-accent/65 bg-la-accent/10;
  }

  &:not(.n-checkbox--disabled):hover {
    @apply border-la-accent bg-la-tint/15;
  }

  .count {
    @apply absolute right-0 bottom-0 rounded bg-black/70 px-1 text-xs leading-4 font-semibold text-white tabular-nums;
  }
}

.loot-cell :deep(.n-checkbox-box-wrapper) {
  @apply absolute top-1.5 left-1.5 z-1;
}

.loot-cell :deep(.n-checkbox__label) {
  @apply w-full min-w-0;
}
</style>
