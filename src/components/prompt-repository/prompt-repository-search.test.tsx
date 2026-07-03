import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PromptRepositoryBoard } from './prompt-repository-board'
import { resetAishortCacheForTests } from '@/lib/data/aishort-prompt-assets'
import { createInitialPromptRepositoryState } from '@/lib/prompt-repository'
import { TestLocaleProvider } from '@/lib/i18n/locale-context'

function promptCards() {
  return document.querySelectorAll('.prompt-card-fixed')
}

// 构造一批模拟 AiShort 资产，验证仓库在大量数据下的搜索和分页行为。
function mockAishortAssets(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `aishort-${i + 1}`,
    categoryCode: 'A',
    categoryName: '内容生产与写作',
    secondaryName: '通用润色/改写',
    title: `测试 Prompt ${i + 1}`,
    content: `摘要：第 ${i + 1} 条山寨 Prompt`,
    tags: ['写作'],
    score: 1,
    qualityTier: '可用资产',
    link: `https://example.com/${i + 1}`,
    language: '中文',
  }))
}

describe('PromptRepositoryBoard search and pagination for large asset set', () => {
  beforeEach(() => {
    window.localStorage.clear()
    resetAishortCacheForTests()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('limits visible cards by default and offers pagination controls at bottom', async () => {
    const assetCount = 120
    const expectedPageCount = Math.ceil((createInitialPromptRepositoryState().prompts.length + assetCount) / 60)
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockAishortAssets(assetCount)),
    })
    vi.stubGlobal('fetch', mockFetch)

    render(
      <TestLocaleProvider>
        <PromptRepositoryBoard />
      </TestLocaleProvider>,
    )

    await waitFor(() => {
      expect(promptCards()).toHaveLength(60)
    })

    // 默认只显示当前页，不应一次渲染全部资产。
    expect(promptCards().length).toBeLessThanOrEqual(60)
    expect(screen.queryByRole('button', { name: /加载更多|Load More/ })).not.toBeInTheDocument()

    const previous = screen.getByRole('button', { name: '上一页' })
    const next = screen.getByRole('button', { name: '下一页' })
    const pageInput = screen.getByLabelText('页码')
    expect(previous).toBeDisabled()
    expect(next).not.toBeDisabled()
    expect(pageInput).toHaveValue(1)
    expect(screen.getByText(`/ ${expectedPageCount} 页`)).toBeInTheDocument()

    fireEvent.change(pageInput, { target: { value: '2' } })

    expect(pageInput).toHaveValue(2)
    expect(previous).not.toBeDisabled()
    expect(screen.getByText('测试 Prompt 51')).toBeInTheDocument()
    expect(promptCards()).toHaveLength(60)
  })

  it('supports searching prompts by title and reduces visible cards', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockAishortAssets(80)),
    })
    vi.stubGlobal('fetch', mockFetch)

    render(
      <TestLocaleProvider>
        <PromptRepositoryBoard />
      </TestLocaleProvider>,
    )

    await waitFor(() => {
      expect(screen.getByText('测试 Prompt 12')).toBeInTheDocument()
    })

    const search = screen.getByPlaceholderText(/搜索|Search/i)
    fireEvent.change(search, { target: { value: '测试 Prompt 12' } })

    expect(promptCards().length).toBeLessThanOrEqual(5)
    expect(screen.getByText('测试 Prompt 12')).toBeInTheDocument()
  })

  it('shows result count text', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockAishortAssets(50)),
    })
    vi.stubGlobal('fetch', mockFetch)

    render(
      <TestLocaleProvider>
        <PromptRepositoryBoard />
      </TestLocaleProvider>,
    )

    await waitFor(() => {
      expect(promptCards().length).toBeGreaterThan(0)
    })

    expect(screen.getAllByText(/共\s*\d+\s*条/).length).toBeGreaterThan(0)
  })

  it('renders original engineering prompts before assets load', () => {
    const mockFetch = vi.fn(() => new Promise(() => {}))
    vi.stubGlobal('fetch', mockFetch)

    render(
      <TestLocaleProvider>
        <PromptRepositoryBoard />
      </TestLocaleProvider>,
    )

    // 初始默认工程示例仍可用
    expect(screen.getByText('Article Rewrite — Engineered Prompt')).toBeInTheDocument()
  })
})