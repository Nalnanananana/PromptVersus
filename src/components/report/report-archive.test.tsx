import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { ReportArchive } from './report-archive'
import { TestLocaleProvider } from '@/lib/i18n/locale-context'
import { ANSWER_HISTORY_STORAGE_KEY, type AnswerHistoryEntry } from '../workbench/workbench-types'
import { OPTIMIZATION_SESSION_STORAGE_KEY } from '@/lib/optimization/optimization-session-storage'

function makeHistory(overrides: Partial<AnswerHistoryEntry>): AnswerHistoryEntry {
  return {
    id: 'run-1',
    createdAt: '2026-07-03T00:00:00.000Z',
    promptTitle: 'Prompt A',
    questionTitle: '题目 A',
    targetModel: 'OpenAI · gpt-5.5',
    judgeModel: 'OpenAI · gpt-5.5',
    totalScore: 80,
    level: 'Good',
    targetAnswer: '答案',
    judgeResult: {
      totalScore: 80,
      level: 'Good',
      dimensions: [{ name: '准确性', score: 80, reason: '可以' }],
      summary: '总结',
      suggestions: ['建议'],
    },
    ...overrides,
  }
}

function renderArchive(history: AnswerHistoryEntry[]) {
  window.localStorage.setItem(ANSWER_HISTORY_STORAGE_KEY, JSON.stringify(history))
  return render(
    <TestLocaleProvider>
      <ReportArchive />
    </TestLocaleProvider>,
  )
}

describe('ReportArchive', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('renders structured controls and numbered report cards', async () => {
    renderArchive([
      makeHistory({ id: 'run-1', promptTitle: 'Prompt A', totalScore: 74, level: 'Average' }),
      makeHistory({ id: 'run-2', promptTitle: 'Prompt B', totalScore: 94, level: 'Excellent' }),
    ])

    await waitFor(() => expect(screen.getByTestId('report-toolbar')).toBeInTheDocument())
    expect(screen.getByTestId('report-prompt-filter')).toBeInTheDocument()
    expect(screen.getByTestId('report-level-filter')).toBeInTheDocument()
    expect(screen.getByTestId('report-sort-mode')).toBeInTheDocument()
    expect(screen.getAllByTestId('report-card')).toHaveLength(2)
    expect(screen.getByText('#001')).toBeInTheDocument()
    expect(screen.getByText('#002')).toBeInTheDocument()
  })

  it('filters reports by prompt title', async () => {
    renderArchive([
      makeHistory({ id: 'run-1', promptTitle: 'Prompt A' }),
      makeHistory({ id: 'run-2', promptTitle: 'Prompt B' }),
    ])

    await waitFor(() => expect(screen.getByTestId('report-toolbar')).toBeInTheDocument())
    fireEvent.change(screen.getByTestId('report-prompt-filter'), { target: { value: 'Prompt B' } })

    const cards = screen.getAllByTestId('report-card')
    expect(cards).toHaveLength(1)
    expect(within(cards[0]).getByText('Prompt B')).toBeInTheDocument()
    expect(within(cards[0]).queryByText('Prompt A')).not.toBeInTheDocument()
  })

  it('sorts reports by score descending', async () => {
    renderArchive([
      makeHistory({ id: 'run-low', promptTitle: 'Low', totalScore: 61, level: 'Average' }),
      makeHistory({ id: 'run-high', promptTitle: 'High', totalScore: 97, level: 'Excellent' }),
    ])

    await waitFor(() => expect(screen.getByTestId('report-toolbar')).toBeInTheDocument())
    fireEvent.change(screen.getByTestId('report-sort-mode'), { target: { value: 'score-desc' } })

    const firstCard = screen.getAllByTestId('report-card')[0]
    expect(within(firstCard).getByText('High')).toBeInTheDocument()
    expect(within(firstCard).getByText('97')).toBeInTheDocument()
  })

  it('shows tabs and switches to optimization sessions', async () => {
    window.localStorage.setItem(
      OPTIMIZATION_SESSION_STORAGE_KEY,
      JSON.stringify([
        {
          id: 'opt-1',
          createdAt: '2026-07-03T00:00:00.000Z',
          promptTitle: '优化会话 A',
          targetModel: 'OpenAI · gpt-5.5',
          judgeModel: 'OpenAI · gpt-5.5',
          initialPrompt: '初始',
          initialScore: 60,
          bestPrompt: '最佳',
          bestScore: 88,
          stopReason: 'max_rounds',
          totalCost: 0.01,
          totalTokens: 500,
          rounds: [],
        },
      ]),
    )
    renderArchive([makeHistory({ id: 'run-1' })])

    await waitFor(() => expect(screen.getByTestId('report-tabs')).toBeInTheDocument())
    // 默认在评测记录标签
    expect(screen.getByTestId('report-toolbar')).toBeInTheDocument()

    fireEvent.click(within(screen.getByTestId('report-tabs')).getByText(/优化会话/))
    expect(screen.getByTestId('optimization-card')).toBeInTheDocument()
    expect(screen.getByText('优化会话 A')).toBeInTheDocument()
  })
})