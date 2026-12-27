import { LootHttpApi } from '@shared/http-api-axios-helper/league-client/loot'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import axios from 'axios'
import { useTranslation } from 'i18next-vue'
import { useMessage } from 'naive-ui'
import { onScopeDispose, ref, shallowRef, watch } from 'vue'

import OpenLoot from './OpenLoot.vue'
import { type Inventory, LootCatalog } from './catalog'
import { type OpenOptions, type OpenProgress, openLoot } from './open'

interface LootStory {
  capsules: number
  chests: number
  mysteryIcons: number
  orbs: number
  keys: number
  disconnected: boolean
  failSecondBatch: boolean
}

const meta = {
  title: 'Main Window/Toolkit/Open Loot',
  parameters: { akariStoryPanelMaxWidth: 800 },
  args: {
    capsules: 6,
    chests: 3,
    mysteryIcons: 3,
    orbs: 0,
    keys: 3,
    disconnected: false,
    failSecondBatch: false
  },
  argTypes: {
    capsules: { name: '英雄魔法引擎', control: { type: 'range', min: 0, max: 50 } },
    chests: { name: '宝箱', control: { type: 'range', min: 0, max: 20 } },
    mysteryIcons: { name: '神秘图标', control: { type: 'range', min: 0, max: 20 } },
    orbs: { name: '活动法球', control: { type: 'range', min: 0, max: 20 } },
    keys: { name: '钥匙', control: { type: 'range', min: 0, max: 20 } },
    disconnected: { name: '未连接客户端' },
    failSecondBatch: { name: '第二批失败' }
  },
  render: (args) => ({
    components: { OpenLoot },
    setup() {
      const { t } = useTranslation(undefined, { keyPrefix: 'toolkit.loot' })
      const message = useMessage()
      const inventory = shallowRef<Inventory>()
      const progress = shallowRef<OpenProgress>()
      const stopping = ref(false)
      let controller: AbortController | undefined

      let stock: Record<string, number> = {}
      let batches = 0

      const keyChests = new Set(['CHEST_day_one', 'CHEST_champion_mastery', 'CHEST_generic'])
      const icons: Record<string, string> = {
        CHEST_689: 'MSI2024_Orb.png',
        CHEST_724: 'Nightbringer2024_Grab_Bag.png',
        CHEST_723: 'Mystery_Icon_490x490.png',
        CHEST_generic: 'chest_generic.png'
      }
      const lootItem = (lootId: string, count: number) => ({
        lootId,
        count,
        type: lootId.startsWith('CHEST_') ? 'CHEST' : 'MATERIAL',
        tilePath: icons[lootId] ? '/lol-game-data/assets/ASSETS/Loot/' + icons[lootId] : '',
        localizedName:
          lootId === 'CHEST_689'
            ? 'MSI 2024 Empyrean Orb'
            : lootId === 'CHEST_724'
              ? 'Nightbringer 2024 Grab Bag'
              : '',
        itemDesc: ''
      })

      const api = new LootHttpApi(
        axios.create({
          adapter: async (config) => {
            const url = new URL(config.url!, 'https://localhost')
            const respond = (data: unknown) => ({
              data,
              status: 200,
              statusText: 'OK',
              headers: {},
              config
            })
            if (config.method === 'get') {
              const id = url.pathname.split('/').at(-1)!
              const ids = keyChests.has(id) ? [id, 'MATERIAL_key'] : [id]
              return respond([
                {
                  type: 'OPEN',
                  recipeName: id + '_OPEN',
                  slots: ids.map((item, slotNumber) => ({
                    slotNumber,
                    quantity: 1,
                    lootIds: [item]
                  }))
                }
              ])
            }

            await new Promise((resolve) => setTimeout(resolve, 700))
            batches++
            if (args.failSecondBatch && batches === 2) {
              throw new Error('Simulated error')
            }

            const ids: string[] = JSON.parse(config.data)
            const repeat = Number(url.searchParams.get('repeat'))
            for (const id of ids) {
              stock[id] -= repeat
            }

            const lootId =
              ids[0] === 'CHEST_199'
                ? 'CHEST_generic'
                : ids[0] === 'CHEST_689'
                  ? 'CHEST_724'
                  : undefined
            if (!lootId) {
              return respond({ added: [] })
            }

            const deltaCount = repeat
            stock[lootId] = (stock[lootId] ?? 0) + deltaCount
            return respond({
              added: [{ playerLoot: lootItem(lootId, stock[lootId]), deltaCount }]
            })
          }
        })
      )

      const catalog = new LootCatalog(api)
      const read = async () => {
        inventory.value = await catalog.read(
          Object.entries(stock).map(([id, count]) => lootItem(id, count)),
          new AbortController().signal
        )
      }

      const refresh = () => {
        stock = {
          CHEST_128: Math.max(args.capsules - 5, 0),
          CHEST_day_one: Math.min(args.chests, 1),
          CHEST_champion_mastery: Math.max(args.chests - 1, 0),
          CHEST_723: args.mysteryIcons,
          CHEST_689: args.orbs,
          MATERIAL_key: args.keys
        }
        for (const id of [199, 133, 134, 135, 136].slice(0, args.capsules)) {
          stock[`CHEST_${id}`] = 1
        }

        void read()
      }

      const open = async (options: OpenOptions) => {
        controller = new AbortController()
        batches = 0
        const summary = await openLoot(
          catalog,
          inventory.value!,
          options,
          controller.signal,
          (value) => {
            progress.value = value
          }
        )
        await read()
        progress.value = undefined
        stopping.value = false

        if (summary.status === 'completed') {
          message.success(() => t('opened', { count: summary.opened }))
        } else {
          message.warning(() => t(summary.status))
        }
      }

      const stop = () => {
        stopping.value = true
        controller?.abort()
      }

      onScopeDispose(() => controller?.abort())
      watch(
        () => [
          args.capsules,
          args.chests,
          args.mysteryIcons,
          args.orbs,
          args.keys,
          args.disconnected
        ],
        refresh,
        {
          immediate: true
        }
      )

      return { args, inventory, progress, stopping, refresh, open, stop }
    },
    template: `<OpenLoot :connected="!args.disconnected" :inventory="args.disconnected ? undefined : inventory"
        :progress="progress" :stopping="stopping"
        @open="open" @refresh="refresh" @stop="stop" />`
  })
} satisfies Meta<LootStory>

export default meta

type Story = StoryObj<typeof meta>

export const Interactive: Story = { name: '交互演示' }
export const EventLoot: Story = { name: '活动法球与新掉落', args: { orbs: 3 } }
export const Shortage: Story = { name: '钥匙不足', args: { keys: 1 } }
export const Many: Story = { name: '批量开启', args: { capsules: 36 } }
export const Failed: Story = { name: '部分成功', args: { failSecondBatch: true } }
export const Empty: Story = {
  name: '空库存',
  args: { capsules: 0, chests: 0, mysteryIcons: 0, keys: 0 }
}
export const Disconnected: Story = { name: '未连接客户端', args: { disconnected: true } }
