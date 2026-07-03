'use client'

/**
 * 客户端语言上下文。
 *
 * 设计要点：
 * - 初次渲染使用默认 zh，避免服务端/客户端 locale 不一致导致的 hydration mismatch。
 * - 通过 useEffect 从 localStorage 读取真实 locale 并切换，避免首屏闪烁。
 * - 提供 t(key, vars) 函数，支持 {placeholder} 模板插值。
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  LOCALE_STORAGE_KEY,
  translations,
  type Locale,
  type TranslationKey,
} from './translations'

interface LocaleContextValue {
  locale: Locale
  setLocale: (next: Locale) => void
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

/**
 * 替换 {placeholder} 模板变量。
 * 纯函数，无副作用，可独立测试。
 */
function interpolate(
  template: string,
  vars?: Record<string, string | number>,
): string {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in vars ? String(vars[key]) : `{${key}}`,
  )
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  // 初次渲染默认 zh，确保 SSR/CSR 一致；挂载后再从 localStorage 读取真实值。
  const [locale, setLocaleState] = useState<Locale>('zh')

  useEffect(() => {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY)
    if (saved === 'zh' || saved === 'en') {
      setLocaleState(saved)
    }
  }, [])

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    localStorage.setItem(LOCALE_STORAGE_KEY, next)
    document.documentElement.lang = next
  }, [])

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      const dict = translations[locale] ?? translations.zh
      const template = dict[key] ?? translations.zh[key] ?? key
      return interpolate(template, vars)
    },
    [locale],
  )

  const value = useMemo(
    () => ({ locale, setLocale, t }),
    [locale, setLocale, t],
  )

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

/**
 * 获取当前语言上下文。
 * 必须在 LocaleProvider 内部使用，否则抛出错误（快速失败）。
 */
export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext)
  if (!ctx) {
    throw new Error('useLocale must be used within a LocaleProvider')
  }
  return ctx
}

/**
 * 仅在测试中使用的便捷 Provider 包装。
 * 允许测试用例指定初始 locale，而不依赖 localStorage。
 */
export function TestLocaleProvider({
  children,
  initial = 'zh',
}: {
  children: ReactNode
  initial?: Locale
}) {
  const [locale, setLocaleState] = useState<Locale>(initial)

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
  }, [])

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      const dict = translations[locale] ?? translations.zh
      const template = dict[key] ?? translations.zh[key] ?? key
      return interpolate(template, vars)
    },
    [locale],
  )

  const value = useMemo(
    () => ({ locale, setLocale, t }),
    [locale, setLocale, t],
  )

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}
