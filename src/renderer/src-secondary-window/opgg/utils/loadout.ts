import { isAbortError } from '@shared/utils/queue-keeper'
import { useTranslation } from 'i18next-vue'
import { useMessage } from 'naive-ui'

import { useOpggPage } from '../context'

export function useLoadout() {
  const message = useMessage()
  const { t } = useTranslation()
  const { isDataStale, applying, apply: applyRecommendation } = useOpggPage()

  const apply = async (kind: 'runes' | 'spells', recommendationId: string) => {
    if (applying.value[kind]) {
      return
    }

    const failureKey =
      kind === 'runes' ? 'opgg.view.setRunesFailedMessage' : 'opgg.view.setSpellsFailedMessage'
    if (isDataStale.value) {
      message.warning(() => t(failureKey, { reason: t('opgg.view.notLoaded') }))
      return
    }

    try {
      await applyRecommendation(kind, recommendationId)
      message.success(() =>
        t('opgg.view.success', {
          reason: t(kind === 'runes' ? 'opgg.view.runes' : 'opgg.view.summonerSpells')
        })
      )
    } catch (error) {
      if (isAbortError(error)) {
        return
      }

      message.warning(() => t(failureKey, { reason: String(error) }))
    }
  }

  return {
    setRunes: (recommendationId: string) => apply('runes', recommendationId),
    setSummonerSpells: (recommendationId: string) => apply('spells', recommendationId)
  }
}
