import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import {
  abort,
  clearFinished,
  getSnapshot,
  startEvaluation,
  subscribe,
} from './evaluation-task-store'
import type { EvaluateAnswerRequest, EvaluateAnswerResponse, FetchFn } from '@/lib/evaluation/answer-evaluation-contract'

function makeRequest(): EvaluateAnswerRequest {
  return {
    prompt: { id: 'p1', title: 'Prompt', content: '内容' },
    question: { id: 'q1', title: '题目', content: '题目内容' },
    targetProvider: {
      id: 'target', kind: 'openai', name: 't', baseUrl: 'https://api.openai.com/v1',
      apiKey: 'k', model: 'gpt-5.5', maxConcurrency: 1, timeoutMs: 60000, retryCount: 0,
    },
    judgeProvider: {
      id: 'judge', kind: 'openai', name: 'j', baseUrl: 'https://api.openai.com/v1',
      apiKey: 'k', model: 'gpt-5.5', maxConcurrency: 1, timeoutMs: 60000, retryCount: 0,
    },
    evaluationPrompt: '评测',
  }
}

function makeResponse(): EvaluateAnswerResponse {
  return {
    runId: 'run-123',
    promptTitle: 'Prompt',
    questionTitle: '题目',
    targetAnswer: '答案',
    createdAt: '2026-07-03T00:00:00.000Z',
    judgeResult: { totalScore: 80, level: 'Good', dimensions: [], summary: '', suggestions: [] },
  } as unknown as EvaluateAnswerResponse
}

/**
 * 控制时间的「可控 fetch」：返回一个 { resolve, reject } 句柄，让测试决定 fetch 何时完成。
 * 模拟「用户切换页面后评测仍在继续」。
 */
function makeControllableFetch() {
  let resolveRef: (value: { ok: true; json: () => Promise<unknown> }) => void = () => {}
  const fetchImpl = vi.fn(() => new Promise((resolve) => {
    resolveRef = resolve
  })) as unknown as FetchFn
  return {
    fetchImpl,
    resolveSuccess() {
      resolveRef({ ok: true, json: async () => makeResponse() })
    },
  }
}

describe('evaluation-task-store', () => {
  beforeEach(() => {
    abort()
  })

  afterEach(() => {
    abort()
    vi.restoreAllMocks()
  })

  it('enters running immediately and reports final result when fetch completes', async () => {
    const { fetchImpl, resolveSuccess } = makeControllableFetch()
    startEvaluation(makeRequest(), { fetchImpl, failureMessage: '失败' })

    expect(getSnapshot().status).toBe('running')
    expect(getSnapshot().response).toBeNull()

    resolveSuccess()
    await vi.waitFor(() => expect(getSnapshot().status).toBe('success'))
    expect(getSnapshot().response?.promptTitle).toBe('Prompt')
  })

  it('survives "unmount" — status remains running after no listener is subscribed', () => {
    const { fetchImpl } = makeControllableFetch()
    startEvaluation(makeRequest(), { fetchImpl, failureMessage: '失败' })

    // 模拟组件卸载：清除所有订阅
    const unsub = subscribe(() => undefined)
    unsub()
    expect(getSnapshot().status).toBe('running')
    // 此时 store 仍持有任务，重挂时新组件通过 getSnapshot 能拿到 running。
    const unsub2 = subscribe(() => undefined)
    expect(getSnapshot().status).toBe('running')
    unsub2()
  })

  it('rejects concurrent start while a task is already running', () => {
    const { fetchImpl } = makeControllableFetch()
    startEvaluation(makeRequest(), { fetchImpl, failureMessage: '失败' })
    const before = getSnapshot()
    // 第二次调用应被忽略
    startEvaluation(makeRequest(), { fetchImpl, failureMessage: '失败2' })
    expect(getSnapshot()).toBe(before)
  })

  it('records error when fetch fails', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: false,
      json: async () => ({ error: '将模型服务调用超时，请检查 Base URL、模型 ID 或调大超时时间。' }),
    })) as unknown as FetchFn
    startEvaluation(makeRequest(), { fetchImpl, failureMessage: '评测失败' })

    await vi.waitFor(() => expect(getSnapshot().status).toBe('error'))
    expect(getSnapshot().error).toContain('超时')
  })

  it('clearFinished only resets terminal states, not running', () => {
    const { fetchImpl } = makeControllableFetch()
    startEvaluation(makeRequest(), { fetchImpl, failureMessage: '失败' })
    expect(getSnapshot().status).toBe('running')
    clearFinished()
    expect(getSnapshot().status).toBe('running')
  })
})