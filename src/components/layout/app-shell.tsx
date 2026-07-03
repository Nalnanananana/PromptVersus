'use client'

import Link from 'next/link'
import {
  BookOpen,
  Brain,
  FileText,
  Books,
  PlayCircle,
  Sparkle,
} from '@phosphor-icons/react'
import { useLocale } from '@/lib/i18n/locale-context'
import type { TranslationKey } from '@/lib/i18n/translations'
import { LanguageSwitcher } from './language-switcher'

const navItems: {
  href: string
  labelKey: TranslationKey
  key: string
  icon: typeof PlayCircle
}[] = [
  { href: '/',                  labelKey: 'nav.workbench',         key: 'workbench',         icon: PlayCircle },
  { href: '/prompts',           labelKey: 'nav.prompts',           key: 'prompts',           icon: Brain },
  { href: '/prompt-repository', labelKey: 'nav.promptRepository', key: 'prompt-repository', icon: Books },
  { href: '/reports',           labelKey: 'nav.reports',           key: 'reports',           icon: FileText },
  { href: '/guide',             labelKey: 'nav.guide',             key: 'guide',             icon: BookOpen },
]

type AppShellProps = {
  children: React.ReactNode
  active?: string
}

export function AppShell({ children, active = 'workbench' }: AppShellProps) {
  const { t } = useLocale()

  return (
    <div className="app-layout glass-grid">
      {/* 背景装饰 — 极淡静态 */}
      <div className="float-blob -top-20 left-[10%] h-80 w-80 bg-orange" />

      <aside className="sidebar-panel" role="navigation">
        {/* 品牌区 */}
        <div className="sidebar-brand" role="banner" aria-label="PromptVersus">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-orange text-white">
              <Sparkle size={18} weight="fill" />
            </span>
            <h1 className="brand-title">PromptVersus</h1>
          </div>
        </div>

        {/* 导航 */}
        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = active === item.key
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`nav-link ${isActive ? 'nav-link-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={18} weight={isActive ? 'fill' : 'duotone'} />
                <span className="flex-1">{t(item.labelKey)}</span>
              </Link>
            )
          })}
        </nav>

        {/* 语言切换器 — 左下角 */}
        <LanguageSwitcher />
      </aside>

      <main className="app-main">
        <div className="page-container">{children}</div>
      </main>
    </div>
  )
}