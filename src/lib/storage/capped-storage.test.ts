import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { writeCappedList, prependCappedEntry } from './capped-storage'

type Item = { id: string }

function isItem(value: unknown): value is Item {
  return Boolean(value && typeof value === 'object' && typeof (value as { id?: unknown }).id === 'string')
}

function quota(): DOMException {
  return new DOMException('exceeded', 'QuotaExceededError')
}

describe('capped-storage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('caps the list to maxEntries, keeping the newest (head)', () => {
    const written = writeCappedList('k', [{ id: 'a' }, { id: 'b' }, { id: 'c' }], 2)
    expect(written).toEqual([{ id: 'a' }, { id: 'b' }])
    expect(JSON.parse(window.localStorage.getItem('k')!)).toEqual([{ id: 'a' }, { id: 'b' }])
  })

  it('drops oldest entries and retries when quota is exceeded', () => {
    const real = Storage.prototype.setItem
    let calls = 0
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      calls += 1
      // 前两次（3 条、2 条）超限，第三次（1 条）成功。
      if (calls < 3) throw quota()
      real.call(this, key, value)
    })

    const written = writeCappedList('k', [{ id: 'new' }, { id: 'mid' }, { id: 'old' }], 3)
    expect(written).toEqual([{ id: 'new' }])
  })

  it('clears the key when not even one entry fits', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw quota()
    })
    const removeSpy = vi.spyOn(Storage.prototype, 'removeItem')

    const written = writeCappedList('k', [{ id: 'a' }], 5)
    expect(written).toEqual([])
    expect(removeSpy).toHaveBeenCalledWith('k')
  })

  it('returns the truncated result without throwing on non-quota errors', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => writeCappedList('k', [{ id: 'a' }], 5)).not.toThrow()
  })

  it('prepends a new entry, dedups by id, and caps', () => {
    window.localStorage.setItem('k', JSON.stringify([{ id: 'a' }, { id: 'b' }]))
    const written = prependCappedEntry('k', { id: 'a' }, isItem, 5)
    // 'a' 去重后重新置顶
    expect(written).toEqual([{ id: 'a' }, { id: 'b' }])
  })
})
