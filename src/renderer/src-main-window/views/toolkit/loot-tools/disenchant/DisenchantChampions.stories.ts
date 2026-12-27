import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { useTranslation } from 'i18next-vue'
import { useMessage } from 'naive-ui'
import { ref } from 'vue'

import DisenchantChampions from './DisenchantChampions.vue'
import type { ChampionShard, DisenchantPlan } from './disenchant'

function shard(
  championId: number,
  name: string,
  value: number,
  count = 1,
  owned = false
): ChampionShard {
  const id = `CHAMPION_RENTAL_${championId}`
  return {
    id,
    championId,
    name,
    value,
    count,
    owned,
    lootName: id,
    recipeName: 'CHAMPION_RENTAL_disenchant'
  }
}

const meta = {
  title: 'Main Window/Toolkit/Disenchant Champions',
  parameters: { akariStoryPanelMaxWidth: 800 },
  render: () => ({
    components: { DisenchantChampions },
    setup() {
      const { t } = useTranslation(undefined, { keyPrefix: 'toolkit.loot.disenchant' })
      const message = useMessage()
      const shards = ref([
        shard(40, '风暴之怒', 270, 3),
        shard(5, '德邦总管', 270),
        shard(51, '皮城女警', 90, 2, true),
        shard(22, '寒冰射手', 90),
        shard(9, '远古恐惧', 270)
      ])

      const apply = (plan: DisenchantPlan) => {
        for (const { lootNames, repeat } of plan.items) {
          const item = shards.value.find((s) => s.lootName === lootNames[0])!
          item.count -= repeat
        }
        shards.value = shards.value.filter((item) => item.count)
        message.success(() => t('success', { count: plan.count }))
      }

      return { shards, apply }
    },
    template: '<DisenchantChampions connected :shards="shards" @disenchant="apply" />'
  })
} satisfies Meta

export default meta

export const Interactive: StoryObj<typeof meta> = { name: '分解英雄碎片' }
