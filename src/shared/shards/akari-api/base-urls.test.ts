import { describe, expect, it } from 'vitest'

import { parseAkariApiBootstrapDocument, resolveAkariStaticUrl } from './base-urls'

describe('Akari API service discovery', () => {
  it('rejects an invalid bootstrap document', () => {
    expect(() => parseAkariApiBootstrapDocument({ schemaVersion: 2 })).toThrow()
  })

  it('resolves and encodes static object names', () => {
    expect(resolveAkariStaticUrl('https://assets.example.com', 'update file.7z')).toBe(
      'https://assets.example.com/update%20file.7z'
    )
  })

  it('allows an authoritative absolute static URL', () => {
    expect(
      resolveAkariStaticUrl('https://assets.example.com', 'https://cdn.example.com/file.7z')
    ).toBe('https://cdn.example.com/file.7z')
  })
})
