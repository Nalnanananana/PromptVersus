import '@testing-library/jest-dom/vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EvaluationWorkbench } from './evaluation-workbench'
import { abort as abortEvaluationTask, startEvaluation } from './evaluation-task-store'
import { TestLocaleProvider } from '@/lib/i18n/locale-context'
import type { EvaluateAnswerRequest, FetchFn } from '@/lib/evaluation/answer-evaluation-contract'
import { WORKBENCH_JUDGE_PROVIDER_STORAGE_KEY, WORKBENCH_TARGET_PROVIDER_STORAGE_KEY } from './workbench-types'

const STORAGE_KEY = 'promptops.workbenchPrompt'
const QUESTION_STORAGE_KEY = 'promptops.workbenchQuestion'
const QUESTION_REPOSITORY_KEY = 'promptops.questionRepository'
const ANSWER_HISTORY_STORAGE_KEY = 'promptops.answerHistory'

function withLocale(node: ReactNode, initial: 'zh' | 'en' = 'zh') {
  return render(<TestLocaleProvider initial={initial}>{node}</TestLocaleProvider>)
}

function saveRunnableProviders() {
  const provider = {
    kind: 'openai',
    model: 'gpt-5.5',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: 'key',
  }
  window.localStorage.setItem(WORKBENCH_TARGET_PROVIDER_STORAGE_KEY, JSON.stringify(provider))
  window.localStorage.setItem(WORKBENCH_JUDGE_PROVIDER_STORAGE_KEY, JSON.stringify(provider))
}

function makeEvalRequest(): EvaluateAnswerRequest {
  return {
    prompt: { id: 'p1', title: 'Prompt', content: '内容' },
    question: { id: 'q1', title: '题目', content: '题目内容' },
    targetProvider: {
      id: 'target', kind: 'openai', name: 'target', baseUrl: 'https://api.openai.com/v1',
      apiKey: 'key', model: 'gpt-5.5', maxConcurrency: 1, timeoutMs: 60000, retryCount: 0,
    },
    judgeProvider: {
      id: 'judge', kind: 'openai', name: 'judge', baseUrl: 'https://api.openai.com/v1',
      apiKey: 'key', model: 'gpt-5.5', maxConcurrency: 1, timeoutMs: 60000, retryCount: 0,
    },
    evaluationPrompt: '评测',
  }
}

describe('EvaluationWorkbench container', () => {
  beforeEach(() => {
    abortEvaluationTask()
    window.localStorage.clear()
  })

  afterEach(() => {
    abortEvaluationTask()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('renders the workbench config child component', () => {
    withLocale(<EvaluationWorkbench />)
    expect(screen.getByTestId('workbench-config')).toBeInTheDocument()
  })

  it('hides results section when there is no response', () => {
    withLocale(<EvaluationWorkbench />)
    expect(screen.queryByTestId('workbench-results')).not.toBeInTheDocument()
  })

  it('localizes the compact status summary labels in English', () => {
    withLocale(<EvaluationWorkbench />, 'en')

    expect(screen.getByText(/Prompt:/)).toBeInTheDocument()
    expect(screen.getByText(/Question:/)).toBeInTheDocument()
    expect(screen.getByText(/Target:/)).toBeInTheDocument()
    expect(screen.getByText(/Judge:/)).toBeInTheDocument()
    expect(screen.queryByText(/题目:/)).not.toBeInTheDocument()
    expect(screen.queryByText(/目标:/)).not.toBeInTheDocument()
    expect(screen.queryByText(/评测:/)).not.toBeInTheDocument()
  })

  it('shows localized, actionable run errors in the top action bar beside the evaluation button', async () => {
    startEvaluation(makeEvalRequest(), {
      failureMessage: '评测失败',
      fetchImpl: vi.fn(async () => ({
        ok: false,
        json: async () => ({ error: '评测模型没有返回合法 JSON' }),
      })) as unknown as FetchFn,
    })

    withLocale(<EvaluationWorkbench />)

    await waitFor(() => {
      expect(screen.getByTestId('workbench-run-error')).toHaveTextContent('模型服务调用超时')
    })
    expect(screen.getByTestId('workbench-run-error')).not.toHaveTextContent('合法 JSON')
    expect(screen.getByTestId('run-evaluation-button')).toBeInTheDocument()
    expect(screen.queryByTestId('workbench-config')).not.toHaveTextContent('模型服务调用超时')
  })

  it('localizes run troubleshooting errors in English', async () => {
    startEvaluation(makeEvalRequest(), {
      failureMessage: 'Evaluation failed',
      fetchImpl: vi.fn(async () => ({
        ok: false,
        json: async () => ({ error: '评测模型没有返回合法 JSON' }),
      })) as unknown as FetchFn,
    })

    withLocale(<EvaluationWorkbench />, 'en')

    await waitFor(() => {
      expect(screen.getByTestId('workbench-run-error')).toHaveTextContent('Model service call timed out')
    })
    expect(screen.getByTestId('workbench-run-error')).not.toHaveTextContent('评测模型')
  })

  it('keeps evaluation running after workbench unmounts and remounts', async () => {
    saveRunnableProviders()
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => undefined)))

    const firstRender = withLocale(<EvaluationWorkbench />)
    const firstButton = screen.getByTestId('run-evaluation-button')
    await waitFor(() => expect(firstButton).not.toBeDisabled())
    await act(async () => {
      fireEvent.click(firstButton)
    })
    await waitFor(() => expect(firstButton).toHaveTextContent('评测中'))

    firstRender.unmount()
    const secondRender = withLocale(<EvaluationWorkbench />)

    expect(screen.getByTestId('run-evaluation-button')).toHaveTextContent('评测中')
    secondRender.unmount()
    abortEvaluationTask()
  })

  it('always uses two-column layout even before a response exists', () => {
    withLocale(<EvaluationWorkbench />)

    const grid = screen.getByTestId('workbench-primary-grid')
    expect(grid).toHaveClass('lg:grid-cols-[minmax(0,0.95fr)_minmax(360px,1.05fr)]')
  })

  it('shows empty history state when run history is empty', () => {
    withLocale(<EvaluationWorkbench />)
    expect(screen.getByTestId('workbench-history')).toBeInTheDocument()
    expect(screen.getByTestId('workbench-history')).toHaveTextContent(/还没有评测记录/)
  })

  it('does not render the removed stats stickers even when history exists', async () => {
    window.localStorage.setItem(
      ANSWER_HISTORY_STORAGE_KEY,
      JSON.stringify([
        {
          id: 'history-1',
          createdAt: '2026-07-03T00:00:00.000Z',
          promptTitle: '历史 Prompt',
          questionTitle: '历史题目',
          targetModel: 'gpt-5.5',
          judgeModel: 'gpt-5.5',
          totalScore: 94,
          level: 'Excellent',
          targetAnswer: '答案',
          judgeResult: { totalScore: 94, level: 'Excellent', dimensions: [], summary: '', suggestions: [] },
        },
      ]),
    )

    withLocale(<EvaluationWorkbench />)

    await waitFor(() => expect(screen.getByText('历史 Prompt')).toBeInTheDocument())
    expect(screen.queryByText('已评测')).not.toBeInTheDocument()
    expect(screen.queryByText('平均分')).not.toBeInTheDocument()
    expect(screen.queryByText('最佳分')).not.toBeInTheDocument()
  })

  it('restores workbench prompt from local storage via hook integration', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ id: 'manual', name: '保留的标题', content: '保留的正文' }),
    )

    withLocale(<EvaluationWorkbench />)

    // The hook reads saved prompt and re-saves it; value must be preserved.
    const stored = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? '{}',
    )
    expect(stored.name).toBe('保留的标题')
    expect(stored.content).toBe('保留的正文')
  })

  it('restores workbench question from local storage via hook integration', () => {
    window.localStorage.setItem(
      QUESTION_STORAGE_KEY,
      JSON.stringify({
        id: 'saved-question',
        title: '保留的题目',
        content: '保留的题目正文',
      }),
    )

    withLocale(<EvaluationWorkbench />)

    const stored = JSON.parse(
      window.localStorage.getItem(QUESTION_STORAGE_KEY) ?? '{}',
    )
    expect(stored.title).toBe('保留的题目')
    expect(stored.content).toBe('保留的题目正文')
  })

  it('imports a standard question from repository via hook integration', () => {
    window.localStorage.setItem(
      QUESTION_REPOSITORY_KEY,
      JSON.stringify({
        categories: [{ id: 'custom', name: '自定义' }],
        questions: [
          {
            id: 'imported-question',
            categoryId: 'custom',
            title: '导入题目',
            content: '导入题目正文',
          },
        ],
      }),
    )

    withLocale(<EvaluationWorkbench importQuestionId="imported-question" />)

    // The hook resolves the imported question and persists it to workbench storage.
    const stored = JSON.parse(
      window.localStorage.getItem(QUESTION_STORAGE_KEY) ?? '{}',
    )
    expect(stored).toMatchObject({
      id: 'imported-question',
      title: '导入题目',
    })
  })

  it('keeps imported question id when remounting after manual edits', () => {
    window.localStorage.setItem(
      QUESTION_REPOSITORY_KEY,
      JSON.stringify({
        categories: [{ id: 'custom', name: '自定义' }],
        questions: [
          {
            id: 'imported-question',
            categoryId: 'custom',
            title: '导入题目',
            content: '导入题目正文',
          },
        ],
      }),
    )
    // Simulate a prior save with manual edits (same id, different title).
    window.localStorage.setItem(
      QUESTION_STORAGE_KEY,
      JSON.stringify({
        id: 'imported-question',
        title: '手动编辑后的题目',
        content: '手动编辑后的正文',
      }),
    )

    withLocale(<EvaluationWorkbench importQuestionId="imported-question" />)

    // The hook should keep the manually edited version because the saved
    // question id matches the imported id.
    const stored = JSON.parse(
      window.localStorage.getItem(QUESTION_STORAGE_KEY) ?? '{}',
    )
    expect(stored).toMatchObject({
      id: 'imported-question',
      title: '手动编辑后的题目',
    })
  })

  it('handles storage unavailability gracefully', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage unavailable')
    })

    expect(() => withLocale(<EvaluationWorkbench />)).not.toThrow()
    expect(screen.getByTestId('workbench-config')).toBeInTheDocument()
  })

  it('ignores malformed answer history from local storage', () => {
    window.localStorage.setItem(
      ANSWER_HISTORY_STORAGE_KEY,
      JSON.stringify([null]),
    )

    expect(() => withLocale(<EvaluationWorkbench />)).not.toThrow()
    // Malformed entries are filtered out, so history is empty and shows
    // the empty-state placeholder.
    expect(screen.getByTestId('workbench-history')).toBeInTheDocument()
    expect(screen.getByTestId('workbench-history')).toHaveTextContent(/还没有评测记录/)
  })

  it('accepts initialPromptId prop without crashing', () => {
    expect(() =>
      withLocale(<EvaluationWorkbench initialPromptId="pv-rewrite-v2" />),
    ).not.toThrow()
    expect(screen.getByTestId('workbench-config')).toBeInTheDocument()
  })

  it('accepts importPromptId prop without crashing', () => {
    expect(() =>
      withLocale(<EvaluationWorkbench importPromptId="some-import-id" />),
    ).not.toThrow()
    expect(screen.getByTestId('workbench-config')).toBeInTheDocument()
  })

  it('renders all three sections structure in correct layout', () => {
    withLocale(<EvaluationWorkbench />)

    // Config should always be present.
    const config = screen.getByTestId('workbench-config')
    expect(config).toBeInTheDocument()

    // The primary grid is always two-column; right side shows a guide panel
    // before a response exists, then swaps to results after.
    const outer = config.closest('.space-y-4')
    expect(outer).toBeInTheDocument()
    const grid = screen.getByTestId('workbench-primary-grid')
    expect(grid).toHaveClass('grid', 'gap-4')
  })
})