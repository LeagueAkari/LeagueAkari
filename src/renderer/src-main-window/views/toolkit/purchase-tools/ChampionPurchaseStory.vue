<template>
  <ChampionPurchase
    v-model:ids="list.championIds"
    v-model:budget="list.budget"
    v-model:skip-free="list.skipFree"
    v-model:strategy="list.strategy"
    :editor="editor"
    presets-ready
    :connected="scene !== 'disconnected'"
    :catalog="catalog"
    :job="job"
    :error="scene === 'loadFailed' || scene === 'balanceFailed' ? scene : undefined"
    :review="scene === 'confirm' ? order : undefined"
    :progress="progress"
    :stopping="scene === 'stopping'"
    :positions-for="positionsFor"
    @refresh="refresh"
    @review="review"
    @cancel="cancel"
    @confirm="confirm"
    @stop="stop"
  />
</template>

<script setup lang="ts">
import type { OrderedChampionPosition } from '@renderer-shared/components/ordered-champion-selector'
import { useTimeoutFn } from '@vueuse/core'
import { useMessage } from 'naive-ui'
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'

import ChampionPurchase from './ChampionPurchase.vue'
import { type ChampionOffer, createShoppingList, planPurchases } from './plan'
import { PRESET_SCHEMA_VERSION } from './presets'
import type { PurchaseJob, PurchaseProgress, PurchaseSummary } from './purchase'
import { type PurchaseResult, usePurchaseMessages } from './usePurchaseMessages'
import { usePurchasePresets } from './usePurchasePresets'

export type PurchaseScene =
  | 'idle'
  | 'maxCount'
  | 'unsaved'
  | 'disconnected'
  | 'loading'
  | 'loadFailed'
  | 'balanceFailed'
  | 'confirm'
  | 'buying'
  | 'stopping'
  | PurchaseResult

const props = defineProps<{
  initialScene: PurchaseScene
  selectionSize: number
  balance: number
  budget: number | null
  current: number
  skipFree: boolean
}>()

const champions: [number, string, OrderedChampionPosition][] = [
  [1, '黑暗之女 安妮', 'MIDDLE'],
  [11, '无极剑圣 易', 'JUNGLE'],
  [15, '战争女神 希维尔', 'BOTTOM'],
  [16, '众星之子 索拉卡', 'UTILITY'],
  [17, '迅捷斥候 提莫', 'JUNGLE'],
  [19, '祖安怒兽 沃里克', 'JUNGLE'],
  [20, '雪原双子 努努和威朗普', 'JUNGLE'],
  [21, '赏金猎人 厄运小姐', 'BOTTOM'],
  [22, '寒冰射手 艾希', 'BOTTOM'],
  [32, '殇之木乃伊 阿木木', 'JUNGLE'],
  [36, '祖安狂人 蒙多医生', 'JUNGLE'],
  [37, '琴瑟仙女 娑娜', 'UTILITY'],
  [51, '皮城女警 凯特琳', 'BOTTOM'],
  [54, '熔岩巨兽 墨菲特', 'JUNGLE'],
  [63, '复仇焰魂 布兰德', 'MIDDLE'],
  [78, '圣锤之毅 波比', 'JUNGLE'],
  [86, '德玛西亚之力 盖伦', 'TOP'],
  [89, '曙光女神 蕾欧娜', 'UTILITY'],
  [99, '光辉女郎 拉克丝', 'MIDDLE'],
  [113, '北地之怒 瑟庄妮', 'JUNGLE'],
  [122, '诺克萨斯之手 德莱厄斯', 'JUNGLE'],
  [131, '皎月女神 黛安娜', 'JUNGLE'],
  [350, '魔法猫咪 悠米', 'UTILITY'],
  [5, '德邦总管 赵信', 'JUNGLE'],
  [9, '远古恐惧 费德提克', 'JUNGLE'],
  [12, '牛头酋长 阿利斯塔', 'UTILITY'],
  [14, '亡灵战神 赛恩', 'MIDDLE'],
  [18, '麦林炮手 崔丝塔娜', 'BOTTOM'],
  [23, '蛮族之王 泰达米尔', 'JUNGLE'],
  [24, '武器大师 贾克斯', 'JUNGLE'],
  [25, '堕落天使 莫甘娜', 'UTILITY'],
  [26, '时光守护者 基兰', 'MIDDLE'],
  [28, '痛苦之拥 伊芙琳', 'JUNGLE'],
  [31, '虚空恐惧 科加斯', 'JUNGLE'],
  [33, '披甲龙龟 拉莫斯', 'JUNGLE'],
  [40, '风暴之怒 迦娜', 'UTILITY']
]

const { showResult } = usePurchaseMessages()
const message = useMessage()

const list = reactive(createShoppingList())
const editor = usePurchasePresets(list)

const scene = ref<PurchaseScene>('idle')
const balance = ref(0)
const offers = reactive(new Map<number, ChampionOffer>())
const order = ref<PurchaseSummary>()
const index = ref(0)

const catalog = computed(() => {
  if (['disconnected', 'loading', 'loadFailed'].includes(scene.value)) {
    return undefined
  }

  return { offers, balance: balance.value }
})

const progress = computed<PurchaseProgress | undefined>(() => {
  if (!order.value || (scene.value !== 'buying' && scene.value !== 'stopping')) {
    return
  }

  return {
    order: order.value,
    champion: order.value.items[index.value],
    current: index.value + 1
  }
})

const job = computed<PurchaseJob | undefined>(() => {
  if (scene.value === 'loading') {
    return scene.value
  }

  return progress.value ? 'buying' : undefined
})

const positionsFor = (id: number) =>
  champions.filter(([key]) => key === id).map(([, , position]) => position)

const review = () => {
  const plan = planPurchases(offers, balance.value, list)
  if (!plan.items.length) {
    return
  }

  order.value = plan
  index.value = 0
  scene.value = 'confirm'

  return order.value
}

const cancel = () => {
  if (scene.value === 'confirm') {
    scene.value = 'idle'
  }
}

const purchaseNext = () => {
  const champion = order.value!.items[index.value]

  offers.get(champion.id)!.owned = true
  balance.value -= champion.price
  index.value++
}

const finish = (result: PurchaseResult) => {
  scene.value = 'idle'
  showResult(result, index.value, order.value!.balance - balance.value)
}

// 交互演示只在内存中模拟购买，Controls 可以指定起始进度。
const timer = useTimeoutFn(
  () => {
    purchaseNext()

    if (scene.value === 'stopping') {
      finish('stopped')
      return
    }

    if (index.value === order.value!.items.length) {
      finish('completed')
      return
    }

    timer.start()
  },
  600,
  { immediate: false }
)

const confirm = () => {
  scene.value = 'buying'
  timer.start()
}

const stop = () => {
  scene.value = 'stopping'

  if (!timer.isPending.value) {
    timer.start()
  }
}

const refresh = () => {
  timer.stop()
  message.destroyAll()

  scene.value = 'idle'
  order.value = undefined
  balance.value = props.balance

  offers.clear()

  champions.forEach(([id, name], i) => {
    offers.set(id, {
      id,
      name,
      subInventoryType: '',
      price: i < 23 ? 225 : 675,
      owned: i < 2,
      free: id === 16
    })
  })
}

const reset = () => {
  refresh()

  editor.restore({
    schemaVersion: PRESET_SCHEMA_VERSION,
    presets: [
      {
        name: '下路组合',
        championIds: [15, 16, 21, 22, 37, 51],
        budget: 900,
        skipFree: true,
        strategy: 'in-order'
      },
      {
        name: '上路英雄',
        championIds: [36, 54, 86, 122, 24],
        budget: null,
        skipFree: false,
        strategy: 'max-count'
      }
    ],
    lastPreset: props.initialScene === 'unsaved' ? '下路组合' : null
  })

  const initial = props.initialScene
  const ids = champions.slice(2).map(([id]) => id)
  if (initial === 'maxCount') {
    // 把一名 675 精萃的英雄放在 225 精萃的英雄前，便于对比两种策略。
    ids.unshift(ids.pop()!)
    list.strategy = 'max-count'
  }

  list.championIds = ids.slice(0, props.selectionSize)
  list.budget = props.budget
  list.skipFree = props.skipFree

  if (
    initial === 'idle' ||
    initial === 'maxCount' ||
    initial === 'unsaved' ||
    initial === 'loading' ||
    initial === 'disconnected' ||
    initial === 'loadFailed' ||
    initial === 'balanceFailed'
  ) {
    scene.value = initial
    return
  }

  const preview = review()
  if (!preview || initial === 'confirm') {
    return
  }

  const count =
    initial === 'completed'
      ? preview.items.length
      : Math.min(props.current - 1, preview.items.length - 1)

  while (index.value < count) {
    purchaseNext()
  }

  if (initial === 'buying' || initial === 'stopping') {
    scene.value = initial
  } else {
    finish(initial)
  }
}

watch(props, reset, { immediate: true })

onBeforeUnmount(() => message.destroyAll())
</script>
