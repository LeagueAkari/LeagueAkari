<template>
  <NTag
    v-if="status"
    class="offer-tag shrink-0"
    size="tiny"
    :bordered="false"
    :color="tagColors[status]"
  >
    {{ t(status) }}
  </NTag>
</template>

<script setup lang="ts">
import { useTranslation } from 'i18next-vue'
import { NTag, useThemeVars } from 'naive-ui'
import { computed } from 'vue'

import type { Catalog } from './purchase'

const { catalog, championId } = defineProps<{
  catalog: Catalog
  championId: number
}>()

const { t } = useTranslation(undefined, { keyPrefix: 'toolkit.purchase' })
const theme = useThemeVars()

const tagColors = computed(() => {
  const { baseColor, infoColor, infoColorPressed } = theme.value

  return {
    owned: {
      color: 'var(--la-offer-tag-owned-bg)',
      textColor: 'light-dark(var(--color-slate-800), var(--la-color-foreground))'
    },
    free: { color: `light-dark(${infoColorPressed}, ${infoColor})`, textColor: baseColor }
  }
})

const status = computed(() => {
  const offer = catalog.offers.get(championId)
  if (offer?.owned) {
    return 'owned'
  }

  return offer?.free ? 'free' : null
})
</script>

<style scoped>
.offer-tag {
  --la-offer-tag-owned-bg: light-dark(
    var(--color-slate-300),
    color-mix(in srgb, var(--la-color-tint) 22%, var(--la-color-bg-primary))
  );
}
</style>
