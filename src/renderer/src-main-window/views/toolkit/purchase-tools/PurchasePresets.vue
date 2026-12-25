<template>
  <div class="flex min-w-0 items-center justify-between gap-3">
    <NSelect
      class="w-52! min-w-0"
      size="small"
      filterable
      clearable
      :value="editor.current?.name ?? null"
      :placeholder="t('selectPreset')"
      :options="options"
      :render-tag="renderPreset"
      :disabled="disabled"
      @update:value="selectPreset"
    />

    <div class="flex shrink-0 items-center gap-1.5">
      <NButton
        size="small"
        secondary
        type="primary"
        :disabled="disabled || (!!editor.current && !editor.dirty)"
        @click="savePreset"
      >
        {{ t(editor.current ? 'save' : 'saveAs') }}
      </NButton>
      <NPopconfirm
        placement="bottom-end"
        :show-icon="false"
        :disabled="disabled || !editor.current"
        :positive-text="t('delete')"
        :negative-text="t('cancel')"
        :positive-button-props="{ type: 'error', size: 'tiny' }"
        :negative-button-props="{ size: 'tiny' }"
        @positive-click="editor.remove"
      >
        <template #trigger>
          <NButton size="small" secondary :disabled="disabled || !editor.current">
            {{ t('delete') }}
          </NButton>
        </template>
        <span class="max-w-72 wrap-anywhere">
          {{ t('deleteConfirm', { name: editor.current?.name }) }}
        </span>
      </NPopconfirm>
      <NButton size="small" secondary :disabled="disabled || !editor.current" @click="exportPreset">
        {{ t('export') }}
      </NButton>
      <NDivider vertical />
      <NButton size="small" secondary :disabled="disabled" @click="promptForName('create')">
        {{ t('create') }}
      </NButton>
      <NButton size="small" secondary :disabled="disabled" @click="open()">
        {{ t('import') }}
      </NButton>
    </div>

    <NModal
      :show="newName !== null"
      preset="dialog"
      :title="() => t(nameAction === 'saveAs' ? 'saveAs' : 'createTitle')"
      :show-icon="false"
      :positive-text="t(nameAction === 'saveAs' ? 'save' : 'create')"
      :negative-text="t('cancel')"
      :positive-button-props="{ disabled: !canCreate }"
      @update:show="newName = null"
      @positive-click="createPreset"
    >
      <NInput
        v-model:value="newName"
        :placeholder="t('name')"
        @keydown.enter.prevent="createPreset"
      />
      <div v-if="duplicate" class="text-la-fg/70 mt-1 text-xs">{{ t('duplicate') }}</div>
    </NModal>

    <NModal
      :show="!!pendingSwitch"
      preset="dialog"
      type="warning"
      :title="() => t('discardTitle')"
      :content="() => t('discardConfirm', { name: editor.current?.name })"
      :positive-text="t('discard')"
      :negative-text="t('cancel')"
      @update:show="pendingSwitch = null"
      @positive-click="confirmSwitch"
    />
  </div>
</template>

<script setup lang="tsx">
import { useFileDialog } from '@vueuse/core'
import { useTranslation } from 'i18next-vue'
import {
  NButton,
  NDivider,
  NInput,
  NModal,
  NPopconfirm,
  NSelect,
  type SelectRenderTag,
  useMessage
} from 'naive-ui'
import { computed, ref, shallowRef } from 'vue'

import { PRESET_SCHEMA_VERSION, UnsupportedPresetVersion, serializePreset } from './presets'
import type { PurchasePresetEditor } from './usePurchasePresets'

const { editor, disabled } = defineProps<{
  editor: PurchasePresetEditor
  disabled: boolean
}>()

const { t } = useTranslation(undefined, { keyPrefix: 'toolkit.purchase' })
const message = useMessage()
const { open, onChange } = useFileDialog({ accept: '.json', multiple: false, reset: true })

const nameAction = ref<'create' | 'saveAs'>('create')
const newName = ref<string | null>(null)
const pendingSwitch = shallowRef<(() => Promise<boolean>) | null>(null)

const trimmedName = computed(() => newName.value?.trim() ?? '')
const duplicate = computed(() => editor.presets.some(({ name }) => name === trimmedName.value))
const canCreate = computed(() => !disabled && !!trimmedName.value && !duplicate.value)

const options = computed(() =>
  editor.presets.map(({ name }) => ({ value: name, label: () => name }))
)

const renderPreset: SelectRenderTag = ({ option }) => (
  <span class="flex min-w-0 items-center gap-1.5">
    <span class="truncate">{option.value}</span>
    {editor.dirty && (
      <span class="size-1.5 shrink-0 rounded-full bg-orange-500 dark:bg-orange-400" />
    )}
  </span>
)

const requestSwitch = (action: () => Promise<boolean>) => {
  if (editor.dirty) {
    pendingSwitch.value = action
    return
  }

  void action()
}

const confirmSwitch = () => {
  const action = pendingSwitch.value
  pendingSwitch.value = null

  return action?.()
}

const selectPreset = (name: string | null) => {
  if (name !== (editor.current?.name ?? null)) {
    requestSwitch(() => editor.select(name))
  }
}

const promptForName = (action: 'create' | 'saveAs') => {
  nameAction.value = action
  newName.value = ''
}

const savePreset = () => {
  if (!editor.current) {
    promptForName('saveAs')
    return
  }

  return editor.save()
}

const createPreset = () => {
  if (!canCreate.value) {
    return false
  }

  const name = trimmedName.value
  newName.value = null

  if (nameAction.value === 'saveAs') {
    return editor.saveAs(name)
  }

  requestSwitch(() => editor.create(name))

  return true
}

const exportPreset = () => {
  const preset = editor.current
  if (!preset) {
    return
  }

  const data = serializePreset(preset)
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))

  const link = document.createElement('a')
  link.href = url
  link.download = `${preset.name}.json`
  link.click()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

onChange(async (files) => {
  const file = files?.[0]
  if (!file) {
    return
  }

  try {
    const text = await file.text()
    if (disabled) {
      return
    }

    if (await editor.addFromFile(text)) {
      message.success(() => t('imported'))
    }
  } catch (error) {
    if (error instanceof UnsupportedPresetVersion) {
      message.error(() =>
        t('unsupportedVersion', { version: error.version, supported: PRESET_SCHEMA_VERSION })
      )
      return
    }

    message.error(() => t('invalidFile'))
  }
})
</script>
