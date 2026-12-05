<template>
  <NPopover
    trigger="hover"
    placement="bottom"
    :show="open"
    :delay="0"
    :animated="false"
    :show-arrow="false"
    :keep-alive-on-hover="skin.chromas.length > 0"
    :theme-overrides="{ padding: '5px 7px' }"
    style="width: max-content; box-sizing: border-box"
    :style="{ maxWidth: `${maxWidth}px` }"
    @update:show="emit('update:open', $event)"
    @clickoutside="emit('update:open', false)"
  >
    <template #trigger>
      <button
        ref="trigger"
        type="button"
        class="skin-face"
        :aria-label="selectedChroma ? `${skin.name} · ${selectedChroma.name}` : skin.name"
        :aria-pressed="selected"
        :aria-expanded="skin.chromas.length ? open : undefined"
        :aria-disabled="disabled || skin.disabled"
        @click="selectOriginal"
        @keydown.down.prevent="focusChromas"
        @keydown.esc="emit('update:open', false)"
      >
        <LcuImage :src="skin.image" class="size-full object-cover" alt="" />
        <span
          v-if="skin.chromas.length"
          class="chroma-dot"
          :style="{ background: selectedChroma?.color }"
          aria-hidden="true"
        />
        <NIcon v-if="selected" class="skin-check" :size="13" aria-hidden="true"
          ><Checkmark
        /></NIcon>
      </button>
    </template>

    <template v-if="skin.chromas.length">
      <div class="flex items-baseline justify-between gap-3 px-1 text-xs">
        <span class="min-w-0 truncate font-semibold">{{ skin.name }}</span>
        <span class="shrink-0 opacity-65">{{
          t('activity.skinSelection.chromas', { count: skin.chromas.length })
        }}</span>
      </div>
      <div ref="menu" @keydown.esc.stop="returnToSkin" @focusout="handleMenuBlur">
        <SkinScrollRow compact :selected-id="selectedId">
          <button
            v-for="variant in variants"
            :key="variant.id"
            type="button"
            class="chroma-option"
            :aria-label="variant.name"
            :aria-pressed="selectedId === variant.id"
            :disabled="disabled"
            @click="emit('select', variant.id)"
          >
            <LcuImage
              :src="variant.image"
              :class="
                variant.id === skin.id
                  ? 'm-1 size-7 rounded-sm object-cover'
                  : 'size-9 object-contain'
              "
              alt=""
            />
            <span class="w-full truncate text-center text-xs" :title="variant.name">{{
              variant.name
            }}</span>
          </button>
        </SkinScrollRow>
      </div>
    </template>
    <span v-else class="text-xs">{{ skin.name }}</span>
  </NPopover>
</template>

<script setup lang="ts">
import LcuImage from '@renderer-shared/components/LcuImage.vue'
import { Checkmark } from '@vicons/ionicons5'
import { useTranslation } from 'i18next-vue'
import { NIcon, NPopover } from 'naive-ui'
import { computed, nextTick, useTemplateRef } from 'vue'

import SkinScrollRow from './SkinScrollRow.vue'
import type { SkinOption } from './types'

const { skin, selectedId, disabled, open } = defineProps<{
  skin: SkinOption
  selectedId?: number
  disabled?: boolean
  open: boolean
  maxWidth: number
}>()
const emit = defineEmits<{ select: [id: number]; 'update:open': [open: boolean] }>()

const { t } = useTranslation()
const trigger = useTemplateRef('trigger')
const menu = useTemplateRef('menu')

const selectedChroma = computed(() => skin.chromas.find((chroma) => chroma.id === selectedId))
const selected = computed(() => skin.id === selectedId || !!selectedChroma.value)

const variants = computed(() => {
  if (skin.disabled) {
    return skin.chromas
  }

  return [{ ...skin, name: t('activity.skinSelection.baseColor') }, ...skin.chromas]
})

const selectOriginal = () => {
  if (!disabled && !skin.disabled) {
    emit('select', skin.id)
  }
}

const focusChromas = async () => {
  if (!skin.chromas.length || disabled) {
    return
  }

  emit('update:open', true)
  await nextTick()

  const option =
    menu.value?.querySelector<HTMLButtonElement>('[aria-pressed="true"]') ??
    menu.value?.querySelector('button')
  option?.focus({ preventScroll: true })
}

const returnToSkin = () => {
  emit('update:open', false)
  trigger.value?.focus({ preventScroll: true })
}

const handleMenuBlur = (event: FocusEvent) => {
  if (!menu.value?.contains(event.relatedTarget as Node | null)) {
    emit('update:open', false)
  }
}
</script>

<style scoped>
@reference '@renderer-shared/assets/css/tailwind.css';

.skin-face,
.chroma-option {
  @apply relative box-border flex shrink-0 cursor-pointer appearance-none items-center justify-center overflow-hidden rounded-sm border-0 bg-transparent p-0 font-[inherit] text-inherit;
}

.skin-face {
  width: 64px;
  height: 46px;
}

.skin-face::after {
  content: '';
  @apply pointer-events-none absolute inset-0 rounded-[inherit] border-2 border-solid border-transparent;
}

.skin-face:hover::after {
  @apply border-black/50 dark:border-white/65;
}

.skin-face[aria-pressed='true']::after {
  @apply border-(--la-color-link);
}

.skin-face:focus-visible,
.chroma-option:focus-visible {
  @apply outline-2 outline-offset-1 outline-(--la-color-link);
}

.skin-face[aria-disabled='true'],
.chroma-option:disabled {
  @apply cursor-not-allowed;
}

.skin-face .skin-check {
  @apply pointer-events-none absolute right-0 bottom-0 rounded-tl-sm bg-(--la-color-link) text-(--la-color-bg-primary);
}

.chroma-dot {
  @apply pointer-events-none absolute bottom-1 left-1 size-2 rounded-full border border-solid border-white/60;
  background: conic-gradient(#f6d575, #b2c8a1, #76b6d0, #b893c7, #f6d575);
}

.chroma-option {
  @apply w-11 flex-col gap-0.5;
}

.chroma-option:hover {
  @apply bg-black/5 dark:bg-white/8;
}

.chroma-option[aria-pressed='true'] {
  @apply bg-(--la-card-muted-surface) text-(--la-color-link);
}
</style>
