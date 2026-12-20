import { loadingDetailView } from '@secondary-window/shards/champion-data/qq101/details-controller'
import type {
  Qq101DetailSectionKey,
  Qq101HeroQuery
} from '@secondary-window/shards/champion-data/qq101/types'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, provide, ref } from 'vue'

import { Qq101PageContextKey } from '../context'
import Qq101ChampionTab from './Qq101ChampionTab.vue'

const meta = {
  title: 'Champion Data/QQ101 Champion',
  component: Qq101ChampionTab,
  render: (_, { parameters }) => ({
    components: { Qq101ChampionTab },
    setup() {
      const position = parameters.jungle ? 'JUNGLE' : 'MIDDLE'
      const championId = parameters.jungle ? 64 : 55
      const query: Qq101HeroQuery = parameters.mayhem
        ? { mode: 'aram_mayhem', kind: 'champion', patch: '16.23' }
        : { mode: 'ranked', position, tier: 255, patch: '16.23' }

      const view = ref(loadingDetailView(championId, query))
      if (parameters.failed && view.value.mode === 'ranked') {
        view.value.sections.positions = { status: 'error', message: 'Preview' }
        view.value.sections.build = { status: 'error', message: 'Preview' }
      }

      const retry = async (key: Qq101DetailSectionKey) => {
        const current = view.value
        if (current.mode !== 'ranked' || (key !== 'positions' && key !== 'build')) {
          return
        }

        current.sections[key] = { status: 'loading' }
        await new Promise((resolve) => setTimeout(resolve, 1000))

        if (key === 'positions') {
          current.sections.positions = {
            status: 'ready',
            data: {
              championId,
              date: '20261129',
              positions: [
                {
                  position: 'MIDDLE',
                  pickRate: 0.06,
                  winRate: 0.51,
                  banRate: 0.04,
                  strengthTier: 'T2',
                  rank: 9,
                  share: 0.98
                }
              ]
            }
          }
        } else {
          const item = (itemIds: number[]) => ({ rank: 1, itemIds, pickRate: 0.46, winRate: 0.52 })
          current.sections.build = {
            status: 'ready',
            data: {
              championId,
              date: '20261129',
              slots: {
                starting: [item([1056, 2003])],
                boots: [item([3020])],
                core: [item([3115, 4645, 3089])],
                fourth: [item([3157])],
                fifth: [],
                sixth: []
              }
            }
          }
        }
      }

      const pageId = computed(() => 'preview')
      const noop = async () => {}

      provide(Qq101PageContextKey, {
        pageId,
        pageState: computed(() => ({
          id: pageId.value,
          entityId: championId,
          query,
          view: view.value,
          modeChange: { status: 'idle' as const }
        })),
        patches: computed(() => ['16.23']),
        applying: computed(() => false),
        retry,
        changeMode: noop,
        changePreferences: noop,
        changePosition: noop,
        changeAugmentStage: noop,
        openChampion: noop,
        openMayhem: noop,
        applyRunes: noop,
        importItemSet: computed(() => noop)
      })
    },
    template: '<div class="flex h-[min(640px,85vh)] w-full max-w-3xl"><Qq101ChampionTab /></div>'
  })
} satisfies Meta<typeof Qq101ChampionTab>

export default meta
type Story = StoryObj<typeof meta>

export const Loading: Story = {}
export const Failed: Story = { parameters: { failed: true } }
export const JungleLoading: Story = { parameters: { jungle: true } }
export const MayhemLoading: Story = { parameters: { mayhem: true } }
