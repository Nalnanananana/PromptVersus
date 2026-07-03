'use client'

/**
 * 通用页面标题 — 在服务端页面中使用。
 *
 * 因为页面（page.tsx）是服务端组件，无法直接调用 useLocale，
 * 所以抽取一个轻量客户端组件来渲染标题/副标题，避免整页转成客户端组件。
 */

import { useLocale } from '@/lib/i18n/locale-context'
import type { TranslationKey } from '@/lib/i18n/translations'
import type { ReactNode } from 'react'

type PageHeadingProps = {
  titleKey: TranslationKey
  subtitleKey?: TranslationKey
  icon?: ReactNode
  variant?: 'hero' | 'section'
}

export function PageHeading({
  titleKey,
  subtitleKey,
  icon,
  variant = 'hero',
}: PageHeadingProps) {
  const { t } = useLocale()

  if (variant === 'section') {
    return (
      <div className="mb-6">
        <h1 className="flex items-center gap-2.5 text-2xl font-semibold tracking-tight text-ink font-heading">
          {icon}
          {t(titleKey)}
        </h1>
        {subtitleKey && (
          <p className="mt-1.5 text-sm font-normal text-text-secondary">{t(subtitleKey)}</p>
        )}
      </div>
    )
  }

  return (
    <div className="mb-6">
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-ink">
        {t(titleKey)}
      </h1>
      {subtitleKey && (
        <p className="mt-1.5 text-sm font-normal text-text-secondary">{t(subtitleKey)}</p>
      )}
    </div>
  )
}