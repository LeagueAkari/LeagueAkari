import { type AppColorTheme, DEFAULT_THEME, resolveThemeSetting } from '@shared/types/app-theme'
import { AkariSupportedPlatform, BaseConfig, NativeSupport } from '@shared/types/common'
import { usePreferredColorScheme } from '@vueuse/core'
import { useTranslation } from 'i18next-vue'
import { defineStore } from 'pinia'
import { computed, ref, shallowReactive, shallowRef } from 'vue'

export const useAppCommonStore = defineStore('shard:app-common-renderer', () => {
  const settings = shallowReactive({
    showFreeSoftwareDeclaration: false,
    locale: 'zh-CN',
    theme: DEFAULT_THEME,
    streamerMode: false,
    streamerModeUseAkariStyledName: false,
    preferredLolSource: 'sgp' as 'sgp' | 'lcu'
  })

  const { t } = useTranslation()

  const version = ref('0.0.0')
  const isRabiVersion = computed(
    () =>
      version.value.includes('-rabi') ||
      version.value.includes('-beta') ||
      version.value.includes('-alpha')
  )
  const isElevated = ref(false)
  const platform = ref<AkariSupportedPlatform>('unknown')
  const isWindows = computed(() => platform.value === 'win32')
  const isMacOS = computed(() => platform.value === 'darwin')
  const startupDeepLink = ref<string | null>(null)
  const overrideAppTitle = ref('') // 可以覆盖掉
  const appTitle = computed(() => overrideAppTitle.value || t('appName', { ns: 'common' }))
  const disableHardwareAcceleration = ref(false)
  const baseConfig = shallowRef<BaseConfig | null>(null)
  const isRunInTempDir = ref(false)

  const nativeSupport = shallowRef<NativeSupport>({
    nativeInput: {
      available: false,
      availableOnCurrentPlatform: false,
      requiresElevation: false
    },
    getLeagueClientWindowPlacement: {
      available: false,
      availableOnCurrentPlatform: false,
      requiresElevation: false
    },
    adjustLeagueClientWindowSize: {
      available: false,
      availableOnCurrentPlatform: false,
      requiresElevation: false
    },
    isProcessForeground: {
      available: false,
      availableOnCurrentPlatform: false,
      requiresElevation: false
    }
  })

  /* for fun only */
  const tempAkariSubscriptionInfo = shallowRef({
    current: 'basic',
    shown: false
  })

  const systemMode = ref<AppColorTheme>('light')
  const preferredColorScheme = usePreferredColorScheme()
  const resolvedTheme = computed(() => {
    return resolveThemeSetting(
      settings.theme,
      preferredColorScheme.value === 'dark' ? 'dark' : 'light'
    )
  })

  const colorTheme = computed<'light' | 'dark'>(() => {
    return resolvedTheme.value.colorTheme
  })

  return {
    settings,
    appTitle,
    overrideAppTitle,
    isElevated,
    platform,
    isWindows,
    isMacOS,
    disableHardwareAcceleration,
    version,
    isRabiVersion,
    baseConfig,
    startupDeepLink,
    isRunInTempDir,
    systemMode,
    resolvedTheme,
    colorTheme,
    nativeSupport,
    tempAkariSubscriptionInfo
  }
})
