'use client'

/**
 * 左下角语言切换器。
 *
 * 纯展示组件，通过 useLocale 获取当前语言并切换。
 * UI 采用小型分段按钮，适配侧边栏底部空间。
 */

import { useLocale } from '@/lib/i18n/locale-context'
import type { Locale } from '@/lib/i18n/translations'

const OPTIONS: { value: Locale; labelKey: 'lang.zh' | 'lang.en' }[] = [
  { value: 'zh', labelKey: 'lang.zh' },
  { value: 'en', labelKey: 'lang.en' },
]

export function LanguageSwitcher() {
  const { locale, setLocale, t } = useLocale()

  return (
    <div
      className="mt-auto flex items-center gap-0.5 rounded-lg border border-outline bg-paper-soft p-0.5"
      data-testid="language-switcher"
    >
      {OPTIONS.map((opt) => {
        const active = locale === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setLocale(opt.value)}
            className={
              'flex-1 rounded-md px-2 py-1.5 text-xs font-semibold transition ' +
              (active
                ? 'bg-ink text-paper'
                : 'text-text-secondary hover:bg-white')
            }
            aria-pressed={active}
          >
            {t(opt.labelKey)}
          </button>
        )
      })}
    </div>
  )
}
