import { TranslationComponent, useTranslation } from 'i18next-vue'
import { useMessage } from 'naive-ui'
import { h } from 'vue'

import BlueEssence from '../blue-essence/BlueEssence.vue'
import type { executePurchases } from './purchase'

export type PurchaseResult = Awaited<ReturnType<typeof executePurchases>>

function withAmount(translation: string, amount: number) {
  return h(TranslationComponent, { translation }, { amount: () => h(BlueEssence, { amount }) })
}

export function usePurchaseMessages() {
  const { t } = useTranslation(undefined, { keyPrefix: 'toolkit.purchase' })
  const message = useMessage()

  const showResult = (result: PurchaseResult, count: number, spent: number) => {
    if (count) {
      message.success(() => withAmount(t('purchased', { count }), spent))
    }

    if (result !== 'completed') {
      message.warning(() => t(result))
    }
  }

  return { showResult }
}
