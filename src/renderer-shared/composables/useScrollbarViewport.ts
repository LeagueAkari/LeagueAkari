import type { NScrollbar } from 'naive-ui'
import type { ScrollbarInst } from 'naive-ui/es/_internal/scrollbar'
import { computed, useTemplateRef } from 'vue'

export function useScrollbarViewport(refName: string) {
  const scrollbar = useTemplateRef<InstanceType<typeof NScrollbar>>(refName)

  return computed(() => {
    const instance = scrollbar.value?.scrollbarInstRef as ScrollbarInst | null | undefined
    return instance?.containerRef ?? null
  })
}
