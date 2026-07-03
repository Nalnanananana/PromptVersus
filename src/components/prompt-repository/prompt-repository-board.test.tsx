import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PromptRepositoryBoard } from './prompt-repository-board'
import { TestLocaleProvider } from '@/lib/i18n/locale-context'

function promptCards() {
  return document.querySelectorAll('.prompt-card-fixed')
}

describe('PromptRepositoryBoard deletion interactions', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('deletes a prompt card and persists the repository', () => {
    render(
      <TestLocaleProvider>
        <PromptRepositoryBoard />
      </TestLocaleProvider>,
    )

    const beforeDelete = promptCards().length
    fireEvent.click(within(promptCards()[0] as HTMLElement).getByRole('button', { name: '删除' }))

    expect(screen.queryByText('文章重写基础 Prompt')).not.toBeInTheDocument()
    expect(promptCards()).toHaveLength(beforeDelete - 1)
    expect(JSON.parse(window.localStorage.getItem('promptops.promptRepository') ?? '{}').prompts).toHaveLength(beforeDelete - 1)
  })

  it('deletes the selected category and its prompt cards', () => {
    render(
      <TestLocaleProvider>
        <PromptRepositoryBoard />
      </TestLocaleProvider>,
    )

    const initialTotal = promptCards().length
    fireEvent.click(screen.getByRole('button', { name: '代码审查' }))
    const categoryCount = promptCards().length
    fireEvent.click(screen.getByRole('button', { name: '删除当前类别' }))

    const saved = JSON.parse(window.localStorage.getItem('promptops.promptRepository') ?? '{}')
    expect(screen.queryByRole('button', { name: '代码审查' })).not.toBeInTheDocument()
    expect(screen.queryByText('代码审查基础 Prompt')).not.toBeInTheDocument()
    expect(screen.queryByText('代码审查根因 Prompt')).not.toBeInTheDocument()
    expect(promptCards()).toHaveLength(initialTotal - categoryCount)
    expect(saved.categories.some((category: { id: string }) => category.id === 'code-review')).toBe(false)
    expect(saved.prompts.some((prompt: { categoryId: string }) => prompt.categoryId === 'code-review')).toBe(false)
  })

  it('does not offer category deletion while all categories are selected', () => {
    render(
      <TestLocaleProvider>
        <PromptRepositoryBoard />
      </TestLocaleProvider>,
    )

    expect(screen.queryByRole('button', { name: '删除当前类别' })).not.toBeInTheDocument()
  })

  it('renders export and import buttons in toolbar', () => {
    render(
      <TestLocaleProvider>
        <PromptRepositoryBoard />
      </TestLocaleProvider>,
    )

    expect(screen.getByRole('button', { name: '导出 JSON' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '导出 TXT' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '导入 JSON' })).toBeInTheDocument()
    expect(screen.getByTestId('prompt-import-input')).toBeInTheDocument()
  })

  it('toggles prompt pin state with active and inactive star styles', () => {
    render(
      <TestLocaleProvider>
        <PromptRepositoryBoard />
      </TestLocaleProvider>,
    )

    const pinButton = screen.getByRole('button', { name: '置顶 代码审查根因 Prompt' })
    expect(pinButton).toHaveAttribute('aria-pressed', 'false')
    expect(pinButton).toHaveClass('text-text-muted')

    fireEvent.click(pinButton)

    const unpinButton = screen.getByRole('button', { name: '取消置顶 代码审查根因 Prompt' })
    expect(within(promptCards()[0] as HTMLElement).getByText('代码审查根因 Prompt')).toBeInTheDocument()
    expect(unpinButton).toHaveAttribute('aria-pressed', 'true')
    expect(unpinButton).toHaveClass('bg-orange-bg')
    expect(JSON.parse(window.localStorage.getItem('promptops.promptRepository') ?? '{}').pinnedPromptIds[0]).toBe('pv-code-v2')

    fireEvent.click(unpinButton)

    const inactiveAgain = screen.getByRole('button', { name: '置顶 代码审查根因 Prompt' })
    expect(within(promptCards()[0] as HTMLElement).getByText('文章重写基础 Prompt')).toBeInTheDocument()
    expect(inactiveAgain).toHaveAttribute('aria-pressed', 'false')
    expect(inactiveAgain).toHaveClass('text-text-muted')
    expect(JSON.parse(window.localStorage.getItem('promptops.promptRepository') ?? '{}').pinnedPromptIds).toEqual([])
  })
})
