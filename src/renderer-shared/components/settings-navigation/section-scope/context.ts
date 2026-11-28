import { useIntersectionObserver, usePreferredReducedMotion } from '@vueuse/core'
import {
  type ComputedRef,
  type InjectionKey,
  computed,
  inject,
  provide,
  readonly,
  shallowReactive
} from 'vue'

interface SettingsSectionScope {
  sectionIds: ComputedRef<string[]>
  visibleSections: Readonly<Partial<Record<string, true>>>
  scrollToSection: (id: string) => void
}

export const SettingsSectionScopeKey: InjectionKey<
  SettingsSectionScope & { register: (id: string, element: HTMLElement) => () => void }
> = Symbol('SettingsSectionScope')

export function provideSettingsSectionScope(viewport: () => HTMLElement | null | undefined) {
  const elements = shallowReactive(new Map<HTMLElement, string>())
  const visibleSections = shallowReactive<Partial<Record<string, true>>>(Object.create(null))
  const targets = computed(() => Array.from(elements.keys()))

  const reducedMotion = usePreferredReducedMotion()

  const sectionIds = computed(() =>
    Array.from(elements)
      .sort(([a], [b]) =>
        a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
      )
      .map(([, id]) => id)
  )

  useIntersectionObserver(
    targets,
    (entries) => {
      for (const { target, intersectionRect } of entries) {
        const id = elements.get(target as HTMLElement)
        if (!id) {
          continue
        }

        if (intersectionRect.width > 0 && intersectionRect.height > 0) {
          visibleSections[id] = true
        } else {
          delete visibleSections[id]
        }
      }
    },
    { root: viewport, threshold: Number.EPSILON }
  )

  const register = (id: string, element: HTMLElement) => {
    if (Array.from(elements.values()).includes(id)) {
      throw new Error(`Section ID already registered in this SettingsSectionProvider: ${id}`)
    }

    elements.set(element, id)

    return () => {
      elements.delete(element)
      delete visibleSections[id]
    }
  }

  const scrollToSection = (id: string) => {
    for (const [element, sectionId] of elements) {
      if (sectionId === id) {
        const options = {
          behavior: reducedMotion.value === 'reduce' ? 'instant' : 'smooth',
          block: 'start',
          inline: 'nearest',
          container: 'nearest'
        } as const

        element.scrollIntoView(options)
        return
      }
    }
  }

  const scope: SettingsSectionScope = {
    sectionIds,
    visibleSections: readonly(visibleSections),
    scrollToSection
  }

  provide(SettingsSectionScopeKey, { ...scope, register })

  return scope
}

export function useSettingsSectionScope(): SettingsSectionScope {
  return inject(SettingsSectionScopeKey)!
}
