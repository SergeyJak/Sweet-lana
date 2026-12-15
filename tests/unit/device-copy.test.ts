import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defaultDeviceCopy, validateDeviceCopy } from '@/lib/device-copy'
import { getDeviceCopy, getPublicDeviceCopy, saveDeviceCopy } from '@/lib/device-copy-store'

let root: string
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'device-copy-test-'))
  vi.stubEnv('ADMIN_DATA_DIR', root)
})
afterEach(() => {
  vi.unstubAllEnvs()
  rmSync(root, { recursive: true, force: true })
})

describe('device copy', () => {
  it('uses the localized source text, including the Morpheus8-only paragraphs', () => {
    const defaults = defaultDeviceCopy('morpheus8', 'lv')
    expect(defaults.result).toMatch(/^Rezultāts:/)
    expect(getDeviceCopy('morpheus8', 'lv')).toEqual({ copy: defaults, revision: 0 })
    expect(defaultDeviceCopy('sylfirm-x', 'lv')).not.toHaveProperty('result')
  })

  it('publishes the new copy only for the selected device and language', () => {
    const initial = getDeviceCopy('morpheus8', 'ru')
    const copy = { ...initial.copy, summary: 'Новое описание', benefits: ['Первый пункт', 'Второй пункт'] }
    const saved = saveDeviceCopy('morpheus8', 'ru', copy, initial.revision)
    expect(saved).toEqual({ copy, revision: 1 })
    expect(getPublicDeviceCopy('morpheus8', 'ru')).toEqual(copy)
    expect(getPublicDeviceCopy('morpheus8', 'lv')).toEqual(defaultDeviceCopy('morpheus8', 'lv'))
    expect(getPublicDeviceCopy('sylfirm-x', 'ru')).toEqual(defaultDeviceCopy('sylfirm-x', 'ru'))
    expect(saveDeviceCopy('morpheus8', 'ru', initial.copy, 0)).toBeNull()
    expect(getDeviceCopy('morpheus8', 'ru')).toEqual(saved)
  })

  it('rejects invalid fields without truncating or permitting Morpheus8 fields on other cards', () => {
    const copy = defaultDeviceCopy('sylfirm-x', 'en')
    expect(validateDeviceCopy('sylfirm-x', { ...copy, summary: 'x'.repeat(2001) })).toBeNull()
    expect(validateDeviceCopy('sylfirm-x', { ...copy, benefits: [' '] })).toBeNull()
    expect(validateDeviceCopy('sylfirm-x', { ...copy, result: 'Wrong card' })).toBeNull()
    expect(validateDeviceCopy('sylfirm-x', { ...copy, summary: '  Plain text  ' })?.summary).toBe('Plain text')
  })

  it('keeps the public page working when persistent storage is unavailable', () => {
    vi.stubEnv('ADMIN_DATA_DIR', join(root, 'missing'))
    expect(getPublicDeviceCopy('morpheus8', 'lv')).toEqual(defaultDeviceCopy('morpheus8', 'lv'))
    expect(() => getDeviceCopy('morpheus8', 'lv')).toThrow()
  })
})
