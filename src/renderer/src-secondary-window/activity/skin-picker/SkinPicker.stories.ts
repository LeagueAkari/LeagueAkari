import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { useArgs } from 'storybook/preview-api'
import { fn } from 'storybook/test'

import SkinPicker from './SkinPicker.vue'
import type { SkinOption } from './types'

// Snapshot of the zh-CN LCU champion catalog for Aurora, 2026-12-05.
const skinRoot = '/lol-game-data/assets/ASSETS/Characters/Aurora/Skins'

function skinFolder(index: number) {
  return index ? `Skin${String(index).padStart(2, '0')}` : 'Base'
}

function chroma(index: number, name: string, color: string): SkinOption['chromas'][number] {
  return {
    id: 893000 + index,
    name,
    image: `${skinRoot}/${skinFolder(index)}/ChromaPreview.ChromaAssetMigration.png`,
    color
  }
}

function skin(
  index: number,
  name: string,
  tile: string,
  chromas: SkinOption['chromas'] = []
): SkinOption {
  return {
    id: 893000 + index,
    name,
    image: `${skinRoot}/${skinFolder(index)}/Images/${tile}`,
    disabled: false,
    chromas
  }
}

const skins = [
  skin(0, '双界灵兔', 'Aurora_splash_tile_0.jpg'),
  skin(1, '幻灵战斗兔 阿萝拉', 'Aurora_splash_tile_1.jpg', [
    chroma(2, '勇气赞歌', '#D33528'),
    chroma(3, '灿烂轰击', '#FFEE59'),
    chroma(4, '坚韧阻击', '#2DA130'),
    chroma(5, '连绵奔袭', '#73BFBE'),
    chroma(6, '钢铁守备', '#27211C'),
    chroma(7, '优雅气度', '#9C68D7'),
    chroma(8, '星流电击', '#5F432B'),
    chroma(9, '梦幻强袭', '#E58BA5'),
    chroma(10, '隐秘夜影', '#F6A630')
  ]),
  skin(11, '慧理之贤 阿萝拉', 'aurora_splash_tile_11.jpg', [
    chroma(12, '斗志', '#D33528'),
    chroma(13, '财富', '#FFEE59'),
    chroma(14, '学识', '#2DA130'),
    chroma(15, '丰足', '#2756CE'),
    chroma(16, '忠诚', '#E58BA5'),
    chroma(17, '权威', '#54209B'),
    chroma(18, '均衡', '#ECF9F8'),
    chroma(19, '哀伤', '#27211C')
  ]),
  skin(20, '绝息圣堂 阿萝拉', 'aurora_splash_tile_20.jpg', [
    chroma(21, '残阳圆舞曲', '#D33528'),
    chroma(22, '昼梦狂想曲', '#FFEE59'),
    chroma(23, '苏生回旋曲', '#2DA130'),
    chroma(24, '日冕摇篮曲', '#54209B'),
    chroma(25, '灵息变奏曲', '#2756CE'),
    chroma(26, '朝霞幻想曲', '#E58BA5'),
    chroma(27, '白夜奏鸣曲', '#ECF9F8'),
    chroma(28, '黑昼交响曲', '#27211C')
  ])
]

const meta = {
  id: 'secondary-window-activity-skin-picker',
  title: '副窗口/进行中/皮肤选择器',
  component: SkinPicker,
  parameters: { akariStoryPanelMaxWidth: 530 },
  args: { championName: '阿萝拉', skins, selectedId: 893001, onSelect: fn() },
  render: (args) => {
    const [, updateArgs] = useArgs()

    return {
      components: { SkinPicker },
      setup() {
        const select = (id: number) => {
          updateArgs({ selectedId: id })
        }

        return { args, select }
      },
      template: '<SkinPicker v-bind="args" @select="select" />'
    }
  }
} satisfies Meta<typeof SkinPicker>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = { name: '皮肤与炫彩' }

export const Chromas: Story = {
  name: '炫彩快选',
  args: { selectedId: 893002 },
  parameters: { akariStoryPanelMaxWidth: 340 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByRole('button', { name: /^幻灵战斗兔 阿萝拉/ }))
  }
}

export const Narrow: Story = { name: '窄栏横滚', parameters: { akariStoryPanelMaxWidth: 250 } }
