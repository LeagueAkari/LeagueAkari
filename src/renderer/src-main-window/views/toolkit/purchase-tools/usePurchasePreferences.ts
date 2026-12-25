import { useInstance } from '@renderer-shared/shards'
import { SettingUtilsRenderer } from '@renderer-shared/shards/setting-utils'
import { useTranslation } from 'i18next-vue'
import { useMessage } from 'naive-ui'
import { onMounted, ref } from 'vue'

import type { ShoppingList } from './plan'
import { PRESET_SCHEMA_VERSION, type PresetSelection, preferencesSchema } from './presets'
import { usePurchasePresets } from './usePurchasePresets'

export function usePurchasePreferences(list: ShoppingList) {
  const settings = useInstance(SettingUtilsRenderer)
  const { t } = useTranslation(undefined, { keyPrefix: 'toolkit.purchase' })
  const message = useMessage()

  const ready = ref(false)

  const persist = async (selection: PresetSelection) => {
    try {
      await settings.set('champion-purchase', 'preferences', selection)

      return true
    } catch {
      message.error(() => t('saveFailed'))

      return false
    }
  }

  const editor = usePurchasePresets(list, persist)

  onMounted(async () => {
    try {
      const data = await settings.get('champion-purchase', 'preferences')

      if (typeof data?.schemaVersion === 'number' && data.schemaVersion !== PRESET_SCHEMA_VERSION) {
        message.error(() =>
          t('unsupportedVersion', { version: data.schemaVersion, supported: PRESET_SCHEMA_VERSION })
        )
        return
      }

      const saved = preferencesSchema.safeParse(data)
      if (saved.success) {
        editor.restore(saved.data)
      } else if (data) {
        message.error(() => t('readFailed'))
      }

      ready.value = true
    } catch {
      message.error(() => t('readFailed'))
    }
  })

  return { editor, ready }
}
