<template>
  <StoryPanel
    title="章节导航"
    description="点击章节定位，或滚动下方的内容。章节进入视口时，对应按钮高亮。"
  >
    <SettingsSectionProvider :viewport="viewport" v-slot="{ visibleSections, scrollToSection }">
      <nav aria-label="章节导航" class="mb-3 flex flex-wrap items-center gap-2">
        <NButton
          v-for="section in sections"
          :key="section.id"
          size="small"
          :type="visibleSections[section.id] ? 'primary' : 'default'"
          :disabled="section.id === 'statistics' && !showStatistics"
          @click="scrollToSection(section.id)"
        >
          {{ section.title }}
        </NButton>
      </nav>

      <NCheckbox v-model:checked="showStatistics" class="mb-3">显示战绩统计章节</NCheckbox>

      <div class="h-72">
        <NScrollbar ref="scrollbar">
          <div class="flex flex-col gap-3">
            <SettingsSection
              v-for="section in displayedSections"
              :key="section.id"
              :section-id="section.id"
              :title="section.title"
            >
              <SettingsRow v-for="[label, value] in section.rows" :key="label" :label="label">
                {{ value }}
              </SettingsRow>
            </SettingsSection>

            <SettingsSection title="版本信息">
              <SettingsRow label="更新通道">正式版</SettingsRow>
            </SettingsSection>
          </div>
        </NScrollbar>
      </div>
    </SettingsSectionProvider>
  </StoryPanel>
</template>

<script setup lang="ts">
import { useScrollbarViewport } from '@renderer-shared/composables/useScrollbarViewport'
import SettingsRow from '@renderer-shared/components/settings-navigation/SettingsRow.vue'
import SettingsSection from '@renderer-shared/components/settings-navigation/SettingsSection.vue'
import { SettingsSectionProvider } from '@renderer-shared/components/settings-navigation/section-scope'
import { NButton, NCheckbox, NScrollbar } from 'naive-ui'
import { computed, ref } from 'vue'

import StoryPanel from '../StoryPanel.vue'

const sections = [
  {
    id: 'window',
    title: '窗口',
    rows: [
      ['主题', '跟随系统'],
      ['界面缩放', '100%']
    ]
  },
  {
    id: 'sources',
    title: '数据源',
    rows: [
      ['默认来源', 'OP.GG'],
      ['段位', '全部段位']
    ]
  },
  {
    id: 'statistics',
    title: '战绩统计',
    rows: [
      ['对局范围', '近 20 场'],
      ['队列', '单双排'],
      ['位置', '全部位置'],
      ['胜率', '显示'],
      ['KDA', '显示'],
      ['参团率', '显示'],
      ['伤害占比', '显示']
    ]
  },
  {
    id: 'preferences',
    title: '偏好',
    rows: [['闪现位置', '自动']]
  }
]

const viewport = useScrollbarViewport('scrollbar')
const showStatistics = ref(true)

const displayedSections = computed(() =>
  sections.filter((section) => section.id !== 'statistics' || showStatistics.value)
)
</script>
