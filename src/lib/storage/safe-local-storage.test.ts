import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readJsonFromStorage, readJsonArrayFromStorage, writeJsonToStorage } from './safe-local-storage'

function isName(value: unknown): value is { name: string } {
  return Boolean(value && typeof value === 'object' && typeof (value as { name?: unknown }).name === 'string')
}

describe('safe-local-storage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('reads valid guarded json', () => {
    window.localStorage.setItem('demo', JSON.stringify({ name: 'PromptOps' }))

    expect(readJsonFromStorage('demo', isName)).toEqual({ name: 'PromptOps' })
  })

  it('returns null for invalid json', () => {
    window.localStorage.setItem('bad', '{')

    expect(readJsonFromStorage('bad', isName)).toBeNull()
  })

  it('returns null when the guard rejects parsed json', () => {
    window.localStorage.setItem('wrong-shape', JSON.stringify({ title: 'PromptOps' }))

    expect(readJsonFromStorage('wrong-shape', isName)).toBeNull()
  })

  it('writes json values', () => {
    writeJsonToStorage('demo', { name: 'PromptOps' })

    expect(window.localStorage.getItem('demo')).toBe(JSON.stringify({ name: 'PromptOps' }))
  })

  it('does not throw when write fails', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })

    expect(() => writeJsonToStorage('demo', { name: 'PromptOps' })).not.toThrow()
  })

  it('reads a guarded json array, filtering invalid elements', () => {
    window.localStorage.setItem('arr', JSON.stringify([{ name: 'a' }, { title: 'b' }, { name: 'c' }]))

    expect(readJsonArrayFromStorage('arr', isName)).toEqual([{ name: 'a' }, { name: 'c' }])
  })

  it('returns empty array for non-array storage', () => {
    window.localStorage.setItem('obj', JSON.stringify({ name: 'a' }))

    expect(readJsonArrayFromStorage('obj', isName)).toEqual([])
  })
})
