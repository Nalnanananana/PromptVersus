import { describe, expect, it, vi } from 'vitest'
import { runOptimization } from './optimizer'
import type { OptimizationConfig, OptimizationRound } from './optimizer-types'
import type { FetchFn } from '@/lib/evaluation/answer-evaluation-contract'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeConfig(overrides?: Partial<OptimizationConfig>): OptimizationConfig {
  return {
    initialPrompt: '你是一个助手。',
    initialPromptTitle: '初始 Prompt',
    questions: [
      { id: 'q1', title: '问题1', content: '什么是 TypeScript？' },
    ],
    targetProvider: {
      id: 'target', kind: 'openai', name: 'Target', baseUrl: 'https://api.openai.com/v1',
      apiKey: 'key', model: 'gpt-5.5', maxConcurrency: 1, timeoutMs: 60000, retryCount: 0,
    },
    judgeProvider: {
      id: 'judge', kind: 'openai', name: 'Judge', baseUrl: 'https://api.openai.com/v1',
      apiKey: 'key', model: 'gpt-5.5', maxConcurrency: 1, timeoutMs: 60000, retryCount: 0,
    },
    optimizerProvider: {
      id: 'optimizer', kind: 'openai', name: 'Optimizer', baseUrl: 'https://api.openai.com/v1',
      apiKey: 'key', model: 'gpt-5.5', maxConcurrency: 1, timeoutMs: 60000, retryCount: 0,
    },
    evaluationPrompt: '请评测',
    budget: {
      maxRounds: 3,
      maxQuestionsPerRound: 5,
    },
    repeatsPerQuestion: 1,
    ...overrides,
  }
}

/** 创建一个模拟的 evaluate-answer API 响应。 */
function makeEvalResponse(score: number) {
  return {
    runId: `run-${Date.now()}`,
    promptTitle: '测试',
    questionTitle: '问题1',
    targetAnswer: '答案内容',
    createdAt: new Date().toISOString(),
    judgeResult: {
      totalScore: score,
      level: score >= 80 ? 'Good' : 'Fair',
      dimensions: [{ name: '准确性', score: Math.round(score / 10), reason: '测试原因' }],
      summary: '测试总结',
      suggestions: ['建议1'],
    },
    usage: {
      targetInputTokens: 100,
      targetOutputTokens: 200,
      judgeInputTokens: 150,
      judgeOutputTokens: 300,
      totalLatencyMs: 1000,
    },
  }
}

/** 创建一个模拟的 optimizer 模型调用响应。 */
function makeOptimizerResponse(newPrompt: string) {
  return {
    content: newPrompt,
    inputTokens: 500,
    outputTokens: 200,
    latencyMs: 800,
  }
}

/**
 * 创建一个可控的 fetchImpl：
 * - evaluate-answer 调用返回指定的分数序列
 * - optimizer 调用返回指定的新 prompt 序列
 */
function makeMockFetch(evalScores: number[], optimizerPrompts: string[]): FetchFn {
  let evalCallIndex = 0
  let optimizerCallIndex = 0

  return async (url: string, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(init.body as string) : {}

    if (url === '/api/evaluate-answer') {
      const score = evalScores[evalCallIndex] ?? 50
      evalCallIndex++
      return {
        ok: true,
        json: async () => makeEvalResponse(score),
      } as unknown as Response
    }

    if (url === '/api/optimize-prompt') {
      const prompt = optimizerPrompts[optimizerCallIndex] ?? '改进版本'
      optimizerCallIndex++
      return {
        ok: true,
        json: async () => makeOptimizerResponse(prompt),
      } as unknown as Response
    }

    return { ok: false, json: async () => ({ error: 'Unknown endpoint' }) } as unknown as Response
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('runOptimization', () => {
  it('completes a full optimization loop and returns the best prompt', async () => {
    // 3 轮，分数递增：60 → 75 → 72（第三轮下降）
    const fetchImpl = makeMockFetch(
      [60, 75, 72],
      ['改进版1', '改进版2'],
    )

    const rounds: OptimizationRound[] = []
    const result = await runOptimization(makeConfig(), {
      fetchImpl,
      onRoundComplete: (round) => { rounds.push(round) },
    })

    expect(result.bestScore).toBe(75)
    expect(result.bestPrompt).toBe('改进版1')
    expect(result.bestRound).toBe(2)
    expect(result.rounds.length).toBe(3)
    expect(result.stopReason).toBe('max_rounds')
    expect(rounds.length).toBe(3)
  })

  it('respects abort signal', async () => {
    const abortController = new AbortController()
    let callCount = 0
    const fetchImpl: FetchFn = async (url) => {
      callCount++
      if (callCount === 1) {
        // 第一次评测完成后 abort
        abortController.abort()
      }
      return {
        ok: true,
        json: async () => makeEvalResponse(70),
      } as unknown as Response
    }

    const result = await runOptimization(
      makeConfig({ budget: { maxRounds: 10, maxQuestionsPerRound: 5 } }),
      { fetchImpl, signal: abortController.signal },
    )

    expect(result.stopReason).toBe('aborted')
  })

  it('handles evaluation API error gracefully', async () => {
    const fetchImpl: FetchFn = async () => {
      return {
        ok: false,
        json: async () => ({ error: '模型超时' }),
      } as unknown as Response
    }

    const result = await runOptimization(makeConfig(), { fetchImpl })

    expect(result.stopReason).toBe('error')
    expect(result.error).toContain('模型超时')
  })

  it('handles multiple questions per round', async () => {
    const config = makeConfig({
      questions: [
        { id: 'q1', title: '问题1', content: '内容1' },
        { id: 'q2', title: '问题2', content: '内容2' },
      ],
      budget: { maxRounds: 1, maxQuestionsPerRound: 5 },
    })

    // 2 题 * 1 轮 = 2 次 eval 调用
    const fetchImpl = makeMockFetch([70, 80], [])

    const result = await runOptimization(config, { fetchImpl })

    expect(result.rounds.length).toBe(1)
    expect(result.rounds[0].questionResults.length).toBe(2)
    expect(result.bestScore).toBe(75) // (70+80)/2
  })
})
