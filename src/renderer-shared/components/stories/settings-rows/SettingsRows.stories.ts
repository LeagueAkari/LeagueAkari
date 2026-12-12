import type { Meta, StoryObj } from '@storybook/vue3-vite'

import SectionNavigationDemo from './SectionNavigationDemo.vue'
import SettingsRowsDemo from './SettingsRowsDemo.vue'

const meta = {
  title: 'Renderer Shared/Foundation/Settings Rows',
  component: SettingsRowsDemo
} satisfies Meta<typeof SettingsRowsDemo>

export default meta

type Story = StoryObj<typeof meta>

export const Overview: Story = {}

export const SectionNavigation: Story = {
  render: () => ({
    components: { SectionNavigationDemo },
    template: '<SectionNavigationDemo />'
  })
}
