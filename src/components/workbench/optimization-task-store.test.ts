import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  abortOptimization,
  clearOptimization,
  getOptimizationSnapshot,
  startOptimization,
  subscribeOptimization,
} from './optimization-task-store'
import type { OptimizationConfig } from '@/lib/optimization/optimizer-types'
import type { FetchFn } from '@/lib/evaluation/answer-evaluation-contract'

function makeConfig(overrides?: Partial<OptimizationConfig>): OptimizationConfig {
  return {
    initialPrompt: '你是一个助手。',
    initialPromptTitle: '测试 Prompt',
    questions: [
      { id: 'q1', title: '问题1', content: '内容' },
    ],
    targetProvider: {
      id: 'target', kind: 'openai', name: 'T', baseUrl: 'https://api.openai.com/v1',
      apiKey: 'key', model: 'gpt-5.5', maxConcurrency: 1, timeoutMs: 60000, retryCount: 0,
    },
    judgeProvider: {
      id: 'judge', kind: 'openai', name: 'J', baseUrl: 'https://api.openai.com/v1',
      apiKey: 'key', model: 'gpt-5.5', maxConcurrency: 1, timeoutMs: 60000, retryCount: 0,
    },
    optimizerProvider: {
      id: 'opt', kind: 'openai', name: 'O', baseUrl: 'https://api.openai.com/v1',
      apiKey: 'key', model: 'gpt-5.5', maxConcurrency: 1, timeoutMs: 60000, retryCount: 0,
    },
    evaluationPrompt: '请评测',
    budget: { maxRounds: 2, maxQuestionsPerRound: 5 },
    repeatsPerQuestion: 1,
    ...overrides,
  }
}

function makeSuccessFetch(scores: number[]): FetchFn {
  let evalIdx = 0
  return async (url: string) => {
    if (url === '/api/evaluate-answer') {
      const score = scores[evalIdx] ?? 70
      evalIdx++
      return {
        ok: true,
        json: async () => ({
          runId: 'r1', promptTitle: 't', questionTitle: 'q', targetAnswer: 'a',
          createdAt: new Date().toISOString(),
          judgeResult: { totalScore: score, level: 'Good', dimensions: [], summary: '', suggestions: [] },
          usage: { targetInputTokens: 10, targetOutputTokens: 20, judgeInputTokens: 10, judgeOutputTokens: 20, totalLatencyMs: 100 },
        }),
      } as unknown as Response
    }
    if (url === '/api/optimize-prompt') {
      return {
        ok: true,
        json: async () => ({ content: '改进 prompt', inputTokens: 100, outputTokens: 50, latencyMs: 200 }),
      } as unknown as Response
    }
    return { ok: false, json: async () => ({ error: 'unknown' }) } as unknown as Response
  }
}

describe('optimization-task-store', () => {
  beforeEach(() => {
    abortOptimization()
    clearOptimization()
  })

  afterEach(() => {
    abortOptimization()
    clearOptimization()
  })

  it('enters running immediately and reports done when complete', async () => {
    const fetchImpl = makeSuccessFetch([70, 75])
    startOptimization(makeConfig(), { fetchImpl })

    expect(getOptimizationSnapshot().status).toBe('running')

    await vi.waitFor(() => expect(getOptimizationSnapshot().status).toBe('done'), { timeout: 3000 })

    const finalSnap = getOptimizationSnapshot()
    expect(finalSnap.bestScore).toBe(75)
    expect(finalSnap.rounds.length).toBe(2)
  })

  it('rejects concurrent optimization starts', () => {
    const fetchImpl = makeSuccessFetch([70])
    startOptimization(makeConfig({ budget: { maxRounds: 10, maxQuestionsPerRound: 5 } }), {
      fetchImpl: () => new Promise(() => {}) as unknown as Promise<Response>, // never resolves
    })

    const snap = getOptimizationSnapshot()
    expect(snap.status).toBe('running')

    // 第二次调用应被忽略
    startOptimization(makeConfig(), { fetchImpl })
    expect(getOptimizationSnapshot().status).toBe('running')
  })

  it('clearOptimization only resets terminal states', async () => {
    const fetchImpl = makeSuccessFetch([80])
    startOptimization(makeConfig({ budget: { maxRounds: 1, maxQuestionsPerRound: 5 } }), { fetchImpl })

    await vi.waitFor(() => expect(getOptimizationSnapshot().status).toBe('done'))

    clearOptimization()
    expect(getOptimizationSnapshot().status).toBe('idle')
  })

  it('notifies subscribers on state change', async () => {
    const listener = vi.fn()
    const unsub = subscribeOptimization(listener)

    startOptimization(
      makeConfig({ budget: { maxRounds: 1, maxQuestionsPerRound: 5 } }),
      { fetchImpl: makeSuccessFetch([80]) },
    )

    await vi.waitFor(() => expect(getOptimizationSnapshot().status).toBe('done'))

    expect(listener).toHaveBeenCalled()
    unsub()
  })
})
