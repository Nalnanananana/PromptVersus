import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { QuestionRepositoryBoard } from './question-repository-board'
import { createInitialQuestionRepositoryState } from '@/lib/question-repository'
import { TestLocaleProvider } from '@/lib/i18n/locale-context'

function questionCards() {
  return document.querySelectorAll('.prompt-card-fixed')
}

describe('QuestionRepositoryBoard', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('renders standard questions as fixed cards', () => {
    render(
      <TestLocaleProvider>
        <QuestionRepositoryBoard />
      </TestLocaleProvider>,
    )

    expect(screen.getByRole('heading', { name: '标准题库' })).toBeInTheDocument()
    expect(screen.getByText('Factual-Boundary Rewrite')).toBeInTheDocument()
    expect(questionCards()).toHaveLength(4)
  })

  it('adds and persists a new question', () => {
    render(
      <TestLocaleProvider>
        <QuestionRepositoryBoard />
      </TestLocaleProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: '+ 新增题目' }))

    expect(screen.getByDisplayValue('新标准题目')).toBeInTheDocument()
    expect(JSON.parse(window.localStorage.getItem('promptops.questionRepository') ?? '{}').questions).toHaveLength(5)
  })

  it('edits title and content', () => {
    render(
      <TestLocaleProvider>
        <QuestionRepositoryBoard />
      </TestLocaleProvider>,
    )

    fireEvent.click(within(questionCards()[0] as HTMLElement).getByRole('button', { name: '编辑' }))
    fireEvent.change(screen.getByDisplayValue('Factual-Boundary Rewrite'), { target: { value: '已编辑题目' } })
    fireEvent.change(screen.getByDisplayValue(/Our system boosts team productivity/), { target: { value: '已编辑正文' } })
    fireEvent.click(screen.getByRole('button', { name: '保存' }))

    expect(screen.getByText('已编辑题目')).toBeInTheDocument()
    const stored = JSON.parse(window.localStorage.getItem('promptops.questionRepository') ?? '{}')
    expect(stored.questions[0]).toMatchObject({ title: '已编辑题目', content: '已编辑正文' })
  })

  it('deletes a question card', () => {
    render(
      <TestLocaleProvider>
        <QuestionRepositoryBoard />
      </TestLocaleProvider>,
    )

    fireEvent.click(within(questionCards()[0] as HTMLElement).getByRole('button', { name: '删除' }))

    expect(screen.queryByText('Factual-Boundary Rewrite')).not.toBeInTheDocument()
    expect(questionCards()).toHaveLength(3)
  })

  it('requires confirmation before deleting a category and its questions', () => {
    render(
      <TestLocaleProvider>
        <QuestionRepositoryBoard />
      </TestLocaleProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Writing Eval' }))
    fireEvent.click(screen.getByRole('button', { name: '删除当前类别' }))

    expect(screen.getByText('将删除该类别及其 1 道题目。')).toBeInTheDocument()
    expect(screen.getByText('Factual-Boundary Rewrite')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '确认删除类别' }))

    expect(screen.queryByText('Factual-Boundary Rewrite')).not.toBeInTheDocument()
  })

  it('imports a question into the workbench', () => {
    render(
      <TestLocaleProvider>
        <QuestionRepositoryBoard />
      </TestLocaleProvider>,
    )

    const importLink = within(questionCards()[0] as HTMLElement).getByRole('link', { name: '导入' })
    fireEvent.click(importLink)

    expect(importLink).toHaveAttribute('href', '/?importQuestionId=rewrite-boundary')
    expect(JSON.parse(window.localStorage.getItem('promptops.pendingQuestionImport') ?? '{}')).toMatchObject({
      id: 'rewrite-boundary',
      title: 'Factual-Boundary Rewrite',
      content: expect.stringContaining('Our system boosts team productivity'),
    })
  })

  it('renders export and import buttons in toolbar', () => {
    render(
      <TestLocaleProvider>
        <QuestionRepositoryBoard />
      </TestLocaleProvider>,
    )

    expect(screen.getByRole('button', { name: '导出 JSON' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '导出 TXT' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '导入 JSON' })).toBeInTheDocument()
    expect(screen.getByTestId('question-import-input')).toBeInTheDocument()
  })

  it('renders bottom pagination with direct page input', () => {
    const base = createInitialQuestionRepositoryState()
    const manyQuestions = Array.from({ length: 70 }, (_, index) => ({
      id: `bulk-question-${index + 1}`,
      categoryId: 'writing',
      title: `批量题目 ${index + 1}`,
      content: `第 ${index + 1} 道题目内容`,
      evaluationFocus: ['测试分页'],
    }))
    window.localStorage.setItem(
      'promptops.questionRepository',
      JSON.stringify({ ...base, questions: manyQuestions }),
    )

    render(
      <TestLocaleProvider>
        <QuestionRepositoryBoard />
      </TestLocaleProvider>,
    )

    expect(screen.getByLabelText('页码')).toHaveValue(1)
    expect(screen.getByText('/ 2 页')).toBeInTheDocument()
    expect(questionCards()).toHaveLength(60)
    expect(within(questionCards()[0] as HTMLElement).queryByLabelText('页码')).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('页码'), { target: { value: '2' } })

    expect(screen.getByText('批量题目 61')).toBeInTheDocument()
    expect(questionCards()).toHaveLength(10)
  })

  it('toggles question pin state with active and inactive star styles', () => {
    render(
      <TestLocaleProvider>
        <QuestionRepositoryBoard />
      </TestLocaleProvider>,
    )

    const pinButton = screen.getByRole('button', { name: '置顶 Code Review Root Cause' })
    expect(pinButton).toHaveAttribute('aria-pressed', 'false')
    expect(pinButton).toHaveClass('text-text-muted')

    fireEvent.click(pinButton)

    const unpinButton = screen.getByRole('button', { name: '取消置顶 Code Review Root Cause' })
    expect(within(questionCards()[0] as HTMLElement).getByText('Code Review Root Cause')).toBeInTheDocument()
    expect(unpinButton).toHaveAttribute('aria-pressed', 'true')
    expect(unpinButton).toHaveClass('bg-orange-bg')
    expect(JSON.parse(window.localStorage.getItem('promptops.questionRepository') ?? '{}').pinnedQuestionIds[0]).toBe('code-review-root-cause')

    fireEvent.click(unpinButton)

    const inactiveAgain = screen.getByRole('button', { name: '置顶 Code Review Root Cause' })
    expect(within(questionCards()[0] as HTMLElement).getByText('Factual-Boundary Rewrite')).toBeInTheDocument()
    expect(inactiveAgain).toHaveAttribute('aria-pressed', 'false')
    expect(inactiveAgain).toHaveClass('text-text-muted')
    expect(JSON.parse(window.localStorage.getItem('promptops.questionRepository') ?? '{}').pinnedQuestionIds).toEqual([])
  })
})
