import { readJsonArrayFromStorage } from './safe-local-storage'

/**
 * capped-storage —— 带容量上限与配额降级的列表持久化。
 *
 * 在 safe-local-storage 之上解决两个问题：
 * 1. 无限增长：列表按 maxEntries 截断，只保留最新的 N 条（约定 items[0] 最新）。
 * 2. 配额溢出：localStorage 写满时 setItem 抛 QuotaExceededError，
 *    safe-local-storage 的 writeJsonToStorage 会静默吞掉导致"看似写入实则丢失"。
 *    这里改为逐条丢弃最旧元素后重试，尽最大努力保住最新数据。
 *
 * 约定：列表按"最新在前"排序（items[0] 最新），因此截断与降级都从尾部（最旧）丢弃。
 */

/** 判断异常是否为存储配额超限。 */
function isQuotaError(error: unknown): boolean {
  if (error instanceof DOMException) {
    // 不同浏览器命名不同：标准 QuotaExceededError / 旧 Firefox NS_ERROR_DOM_QUOTA_REACHED
    return error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED'
  }
  return false
}

/**
 * 写入一个"最新在前"的列表，最多保留 maxEntries 条。
 * 遇配额超限时逐条丢弃最旧元素重试，返回最终真正写入的条目。
 * 非配额错误（如隐私模式禁用存储）静默返回原截断结果，不抛出。
 */
export function writeCappedList<T>(key: string, items: T[], maxEntries: number): T[] {
  if (typeof window === 'undefined') return items.slice(0, maxEntries)

  const capped = items.slice(0, Math.max(0, maxEntries))
  let attempt = capped

  while (attempt.length > 0) {
    try {
      window.localStorage.setItem(key, JSON.stringify(attempt))
      return attempt
    } catch (error) {
      if (!isQuotaError(error)) return attempt
      // 配额超限：丢弃最旧一条后重试。
      attempt = attempt.slice(0, attempt.length - 1)
    }
  }

  // 一条都写不下：清掉旧值，返回空。
  try {
    window.localStorage.removeItem(key)
  } catch {
    // 存储不可用，忽略。
  }
  return []
}

/**
 * 往"最新在前"的列表头部插入一条，去重（按 id）后按 maxEntries 截断并落盘。
 * 读取用 safe-local-storage 的数组守卫，保证坏数据被过滤。
 */
export function prependCappedEntry<T extends { id: string }>(
  key: string,
  entry: T,
  guard: (value: unknown) => value is T,
  maxEntries: number,
): T[] {
  const existing = readJsonArrayFromStorage(key, guard).filter((item) => item.id !== entry.id)
  return writeCappedList(key, [entry, ...existing], maxEntries)
}
