import type { Meta, StoryObj } from '@storybook/vue3-vite'

import ChampionPurchaseStory, { type PurchaseScene } from './ChampionPurchaseStory.vue'

const scenes = {
  idle: '选择英雄',
  maxCount: '优先更多',
  unsaved: '预设有未保存的修改',
  disconnected: '未连接客户端',
  loading: '加载中',
  loadFailed: '加载失败',
  balanceFailed: '余额更新失败',
  confirm: '确认购买',
  buying: '购买中',
  stopping: '正在停止',
  completed: '购买成功',
  stopped: '已停止',
  failed: '购买失败'
} satisfies Record<PurchaseScene, string>

const meta = {
  title: 'Main Window/Toolkit/Champion Purchase',
  component: ChampionPurchaseStory,
  parameters: { akariStoryPanelMaxWidth: 800 },
  args: {
    initialScene: 'idle',
    selectionSize: 7,
    balance: 1725,
    budget: null,
    current: 3,
    skipFree: true
  },
  argTypes: {
    initialScene: {
      name: '初始状态',
      control: { type: 'select', labels: scenes },
      options: Object.keys(scenes)
    },
    selectionSize: { name: '选择数量', control: { type: 'range', min: 0, max: 33, step: 1 } },
    current: { name: '当前购买序号', control: { type: 'range', min: 1, max: 33, step: 1 } },
    balance: { name: '蓝色精萃', control: { type: 'number', min: 0 } },
    budget: { name: '单次预算', control: { type: 'number', min: 0 } },
    skipFree: { name: '跳过免费英雄', control: 'boolean' }
  }
} satisfies Meta<typeof ChampionPurchaseStory>

export default meta

type Story = StoryObj<typeof meta>

export const Interactive: Story = { name: '交互演示' }
export const Unsaved: Story = { name: '预设 · 未保存', args: { initialScene: 'unsaved' } }
export const Empty: Story = { name: '空名单', args: { selectionSize: 0 } }
export const Budget: Story = { name: '预算不足', args: { budget: 500 } }
export const MaxCount: Story = {
  name: '优先更多',
  args: { initialScene: 'maxCount', selectionSize: 5, budget: 675 }
}
export const Confirm: Story = { name: '确认购买', args: { initialScene: 'confirm' } }

const longList = { selectionSize: 31, balance: 30000 }

export const LongList: Story = {
  name: '确认购买 · 30 名英雄',
  args: { ...longList, initialScene: 'confirm' }
}

export const Buying: Story = { name: '购买中', args: { initialScene: 'buying' } }
export const Stopping: Story = { name: '正在停止', args: { initialScene: 'stopping' } }
export const Completed: Story = { name: '购买成功', args: { initialScene: 'completed' } }
export const Failed: Story = { name: '部分成功 · 购买失败', args: { initialScene: 'failed' } }

export const Disconnected: Story = {
  name: '未连接客户端',
  args: { initialScene: 'disconnected' }
}

export const Loading: Story = {
  name: '加载中',
  args: { initialScene: 'loading', selectionSize: 0 }
}

export const LoadFailed: Story = { name: '加载失败', args: { initialScene: 'loadFailed' } }
