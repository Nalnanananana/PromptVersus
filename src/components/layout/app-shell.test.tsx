import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AppShell } from './app-shell'
import { TestLocaleProvider } from '@/lib/i18n/locale-context'

describe('AppShell brand', () => {
  it('keeps only the product name in the sidebar brand area', () => {
    render(
      <TestLocaleProvider>
        <AppShell>
          <main>页面内容</main>
        </AppShell>
      </TestLocaleProvider>,
    )

    const brand = screen.getByRole('banner', { name: 'PromptVersus' })
    expect(brand).toHaveTextContent('PromptVersus')
    expect(brand).not.toHaveTextContent('Project')
    expect(brand).not.toHaveTextContent('Prompt 模型评测工作台')
  })

  it('renames the prompt navigation entry to standard question bank', () => {
    render(
      <TestLocaleProvider>
        <AppShell>
          <main>页面内容</main>
        </AppShell>
      </TestLocaleProvider>,
    )

    expect(screen.getByRole('link', { name: /标准题库/ })).toHaveAttribute('href', '/prompts')
    expect(screen.queryByRole('link', { name: /^Prompt$/ })).not.toBeInTheDocument()
  })

  it('uses product-oriented navigation labels for the core workflow', () => {
    render(
      <TestLocaleProvider>
        <AppShell>
          <main>页面内容</main>
        </AppShell>
      </TestLocaleProvider>,
    )

    expect(screen.getByRole('link', { name: /评测工作台/ })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: /标准题库/ })).toHaveAttribute('href', '/prompts')
    expect(screen.getByRole('link', { name: /Prompt 仓库/ })).toHaveAttribute('href', '/prompt-repository')
    expect(screen.getByRole('link', { name: /评测报告/ })).toHaveAttribute('href', '/reports')
  })

  it('renders the language switcher in the sidebar', () => {
    render(
      <TestLocaleProvider>
        <AppShell>
          <main>页面内容</main>
        </AppShell>
      </TestLocaleProvider>,
    )

    expect(screen.getByTestId('language-switcher')).toBeInTheDocument()
  })
})