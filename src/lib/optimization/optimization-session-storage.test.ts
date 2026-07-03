import { beforeEach, describe, expect, it } from 'vitest'
import {
  OPTIMIZATION_SESSION_STORAGE_KEY,
  buildSessionEntry,
  isOptimizationSessionEntry,
  readOptimizationSessions,
  saveOptimizationSession,
} from './optimization-session-storage'
import type { OptimizationResult, OptimizationRound } from './optimizer-types'

function makeRound(round: number, score: number, prompt: string): OptimizationRound {
  return {
    round,
    promptContent: prompt,
    questionResults: [],
    averageScore: score,
    tokenCount: 100,
    latencyMs: 500,
  }
}

function makeResult(): OptimizationResult {
  return {
    bestPrompt: '改进版 Prompt',
    bestScore: 82,
    bestRound: 2,
    rounds: [makeRound(1, 60, '初始 Prompt'), makeRound(2, 82, '改进版 Prompt')],
    stopReason: 'max_rounds',
    totalTokens: 200,
    totalLatencyMs: 1000,
  }
}

describe('optimization-session-storage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('builds a session entry capturing initial and best prompts, without secrets', () => {
    const entry = buildSessionEntry(makeResult(), {
      promptTitle: '客服助手',
      targetModel: 'OpenAI · gpt-5.5',
      judgeModel: 'Claude · opus',
    })

    expect(entry.promptTitle).toBe('客服助手')
    expect(entry.initialPrompt).toBe('初始 Prompt')
    expect(entry.initialScore).toBe(60)
    expect(entry.bestPrompt).toBe('改进版 Prompt')
    expect(entry.bestScore).toBe(82)
    expect(entry.rounds).toHaveLength(2)
    // 不应带出任何 apiKey/provider 明文对象
    expect(JSON.stringify(entry)).not.toContain('apiKey')
  })

  it('persists and reads back sessions, newest first', () => {
    const first = buildSessionEntry(makeResult(), { promptTitle: 'A', targetModel: 't', judgeModel: 'j' })
    const second = { ...first, id: 'opt-2', promptTitle: 'B' }

    saveOptimizationSession(first)
    saveOptimizationSession(second)

    const sessions = readOptimizationSessions()
    expect(sessions[0].promptTitle).toBe('B')
    expect(sessions[1].promptTitle).toBe('A')
  })

  it('rejects malformed stored data via the guard', () => {
    window.localStorage.setItem(OPTIMIZATION_SESSION_STORAGE_KEY, JSON.stringify([{ id: 'x' }]))
    expect(readOptimizationSessions()).toEqual([])
  })

  it('guards entry shape', () => {
    expect(isOptimizationSessionEntry({ id: 'a' })).toBe(false)
    expect(
      isOptimizationSessionEntry({
        id: 'a',
        createdAt: '2026-01-01',
        promptTitle: 't',
        initialPrompt: 'p',
        bestPrompt: 'b',
        bestScore: 80,
        rounds: [],
      }),
    ).toBe(true)
  })
})
