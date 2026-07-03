import type { Metadata } from 'next'
import Script from 'next/script'
import { Fredoka, JetBrains_Mono, Nunito } from 'next/font/google'
import './globals.css'
import { LOCALE_STORAGE_KEY, type Locale } from '@/lib/i18n/translations'
import { LocaleProvider } from '@/lib/i18n/locale-context'

const fredoka = Fredoka({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-fredoka',
})

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800', '900'],
  display: 'swap',
  variable: '--font-nunito',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '600'],
  display: 'swap',
  variable: '--font-mono',
})

export const metadata: Metadata = {
  title: 'PromptVersus',
  description: 'Open-source workbench to evaluate, compare, and auto-optimize your prompts.',
}

const themeInitScript = `
(() => {
  try {
    const key = 'promptops.theme';
    const saved = localStorage.getItem(key);
    const mode = saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.themeMode = mode;
  } catch {
    document.documentElement.dataset.theme = 'dark';
    document.documentElement.dataset.themeMode = 'system';
  }
})();
`

/**
 * 语言初始化脚本：在 React 挂载前从 localStorage 读取用户语言偏好并设置 <html lang>，
 * 避免语言切换时出现首屏闪烁。默认 zh-CN。
 */
const localeInitScript = `
(() => {
  try {
    const stored = localStorage.getItem('${LOCALE_STORAGE_KEY}');
    const locale = stored === 'en' ? 'en' : 'zh';
    document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN';
  } catch {
    document.documentElement.lang = 'zh-CN';
  }
})();
`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className={`${fredoka.variable} ${nunito.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <head>
        <Script id="theme-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <Script id="locale-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: localeInitScript }} />
      </head>
      <body>
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  )
}
