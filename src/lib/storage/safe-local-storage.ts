export function readJsonFromStorage<T>(key: string, guard: (value: unknown) => value is T): T | null {
  if (typeof window === 'undefined') return null

  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return guard(parsed) ? parsed : null
  } catch {
    return null
  }
}

/** 读取并校验一个 JSON 数组，逐元素通过 guard 过滤后返回。 */
export function readJsonArrayFromStorage<T>(key: string, guard: (value: unknown) => value is T): T[] {
  if (typeof window === 'undefined') return []

  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(guard)
  } catch {
    return []
  }
}

export function writeJsonToStorage(key: string, value: unknown): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage may be unavailable in private or restricted browser contexts.
  }
}
