import { describe, expect, it } from 'vitest'

import { writeClipboardText } from './clipboard'

describe('writeClipboardText', () => {
  it('fails clearly when the Clipboard API is unavailable', async () => {
    await expect(writeClipboardText('hello', null)).rejects.toThrow('Clipboard API is unavailable')
  })
})
