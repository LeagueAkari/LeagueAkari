import '@renderer-shared/assets/css/tailwind.css'

import '@renderer-shared/assets/css/base-styles.css'
import '@renderer-shared/assets/css/github-markdown.css'
import '@renderer-shared/assets/css/lol-view.css'
import { useColorThemeAttr } from '@renderer-shared/composables/useColorThemeAttr'
import { i18next } from '@renderer-shared/i18n'
import { AkariResourceProvider } from '@renderer-shared/providers/akari-resource'
import { createStorybookAkariResourceProvider } from '@renderer-shared/providers/akari-resource/storybook'
import { useAppCommonStore } from '@renderer-shared/shards/app-common/store'
import {
  getNaiveUiLocale,
  getNaiveUiTheme,
  getNaiveUiThemeOverrides
} from '@renderer-shared/theme/naive-ui'
import { APP_THEME_IDS, THEME_MODES, getFixedThemeMode } from '@shared/types/app-theme'
import { type Preview, setup } from '@storybook/vue3-vite'
import { usePreferredDark } from '@vueuse/core'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import duration from 'dayjs/plugin/duration'
import relativeTime from 'dayjs/plugin/relativeTime'
import I18nextVue from 'i18next-vue'
import { NConfigProvider, NDialogProvider, NMessageProvider, NNotificationProvider } from 'naive-ui'
import { createPinia } from 'pinia'
import { computed, watchEffect } from 'vue'

import './preview.css'

dayjs.extend(relativeTime)
dayjs.extend(duration)

setup((app) => {
  app.use(createPinia())
  app.use(I18nextVue, { i18next })
})

const preview: Preview = {
  globalTypes: {
    themeId: {
      description: 'League Akari theme',
      toolbar: {
        title: 'Theme',
        icon: 'paintbrush',
        items: APP_THEME_IDS.map((value) => ({ value, title: value }))
      }
    },
    mode: {
      description: 'Appearance',
      toolbar: { title: 'Appearance', icon: 'mirror', items: [...THEME_MODES] }
    },
    locale: {
      description: 'Locale',
      toolbar: {
        title: 'Locale',
        icon: 'globe',
        items: [
          { value: 'zh-CN', title: 'zh-CN' },
          { value: 'en', title: 'en' }
        ]
      }
    }
  },
  initialGlobals: {
    themeId: 'classic',
    mode: 'dark',
    locale: 'zh-CN'
  },
  parameters: {
    layout: 'fullscreen'
  },
  decorators: [
    (story, context) => ({
      components: {
        Story: story(),
        AkariResourceProvider,
        NConfigProvider,
        NDialogProvider,
        NMessageProvider,
        NNotificationProvider
      },
      setup() {
        const appCommon = useAppCommonStore()
        const systemDark = usePreferredDark()
        const colorTheme = computed(() => appCommon.colorTheme)
        const locale = computed(() => (context.globals.locale === 'zh-CN' ? 'zh-CN' : 'en'))
        const naiveUiTheme = computed(() => getNaiveUiTheme(colorTheme.value))
        const compactMessages = !context.title.startsWith('Main Window/')
        const naiveUiThemeOverrides = computed(() =>
          getNaiveUiThemeOverrides(appCommon.resolvedTheme.palette, compactMessages)
        )
        const naiveUiLocale = computed(() => getNaiveUiLocale(locale.value))
        const storyPanelMaxWidth = computed(() => {
          const value = context.parameters.akariStoryPanelMaxWidth

          if (typeof value === 'number') {
            return `${value}px`
          }

          if (typeof value === 'string') {
            return value
          }

          return '1120px'
        })
        const akariResourceProvider = createStorybookAkariResourceProvider({
          locale,
          colorMode: colorTheme
        })

        useColorThemeAttr(() => appCommon.resolvedTheme)

        watchEffect(() => {
          appCommon.systemMode = systemDark.value ? 'dark' : 'light'
          appCommon.settings.theme = {
            themeId: context.globals.themeId,
            mode: getFixedThemeMode(context.globals.themeId) ?? context.globals.mode
          }
          appCommon.settings.locale = locale.value
          void i18next.changeLanguage(locale.value)
        })

        return {
          naiveUiLocale,
          naiveUiTheme,
          naiveUiThemeOverrides,
          storyPanelMaxWidth,
          akariResourceProvider
        }
      },
      template: `
        <NConfigProvider
          :theme-overrides="naiveUiThemeOverrides"
          :theme="naiveUiTheme"
          :locale="naiveUiLocale.locale"
          :date-locale="naiveUiLocale.dateLocale"
          abstract
          inline-theme-disabled
        >
          <NMessageProvider placement="top-right">
            <NNotificationProvider placement="bottom-right">
              <NDialogProvider>
                <div class="akari-story-shell">
                  <div
                    class="akari-story-panel"
                    :style="{ '--akari-story-panel-max-width': storyPanelMaxWidth }"
                  >
                    <AkariResourceProvider :value="akariResourceProvider">
                      <Story />
                    </AkariResourceProvider>
                  </div>
                </div>
              </NDialogProvider>
            </NNotificationProvider>
          </NMessageProvider>
        </NConfigProvider>
      `
    })
  ]
}

export default preview
