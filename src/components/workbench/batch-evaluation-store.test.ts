import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EvaluateAnswerRequest, EvaluateAnswerResponse } from '@/lib/evaluation/answer-evaluation-contract'
import {
  abortBatch,
  clearFinishedBatch,
  getBatchSnapshot,
  startBatchEvaluation,
  subscribeBatch,
  type FetchFn,
} from './batch-evaluation-store'

// ---------------------------------------------------------------------------
// 工具：构造 fake fetch 返回与 response 对象
// ---------------------------------------------------------------------------

function makeResponse(runId: string, score: number): EvaluateAnswerResponse {
  return {
    runId,
    promptTitle: `prompt-${runId}`,
    questionTitle: 'q',
    targetAnswer: `answer-${runId}`,
    judgeResult: {
      totalScore: score,
      level: 'B',
      dimensions: [],
      summary: '',
      suggestions: [],
    },
    createdAt: '2025-01-01T00:00:00Z',
    usage: {
      targetInputTokens: 10,
      targetOutputTokens: 20,
      judgeInputTokens: 30,
      judgeOutputTokens: 40,
      totalLatencyMs: 100,
    },
  }
}

function makeRequest(id: string): EvaluateAnswerRequest {
  return {
    prompt: { id, title: id, content: 'c' },
    question: { id: 'q', title: 'q', content: 'c' },
    targetProvider: { id: 't', kind: 'openai', name: 't', baseUrl: '', apiKey: '', model: 'm', maxConcurrency: 1, timeoutMs: 1, retryCount: 0 },
    judgeProvider: { id: 'j', kind: 'openai', name: 'j', baseUrl: '', apiKey: '', model: 'm', maxConcurrency: 1, timeoutMs: 1, retryCount: 0 },
    evaluationPrompt: 'p',
  }
}

/** 单次调用的结果：要么成功返回 response，要么抛 Error。 */
type FetchOutcome = EvaluateAnswerResponse | Error

/**
 * 构造 fake fetchImpl：按序消费 outcome 列表。
 * - outcome 是 EvaluateAnswerResponse → 返回 { ok, json }
 * - outcome 是 Error → 抛出
 */
function fakeFetchImpl(outcomes: FetchOutcome[]) {
  let callIndex = 0
  const fetchImpl = vi.fn(async (_url: string, init: { signal?: AbortSignal } = {}) => {
    const idx = callIndex++
    const outcome = outcomes[idx]
    if (outcome instanceof Error) {
      if (init.signal?.aborted) throw outcome
      throw outcome
    }
    return {
      ok: true,
      json: async () => outcome,
    } as unknown as Response
  })
  return fetchImpl as unknown as FetchFn
}

/** 构造一个永远 pending 的 fetchImpl：挂起直到外部 abort signal 触发 reject。 */
function pendingFetchImpl() {
  const fetchImpl = vi.fn(async (_url: string, init: { signal?: AbortSignal } = {}) => {
    return new Promise<Response>((_, reject) => {
      const signal = init.signal
      if (signal) {
        if (signal.aborted) reject(new DOMException('aborted', 'AbortError'))
        else signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
      }
    })
  })
  return fetchImpl as unknown as FetchFn
}

// ---------------------------------------------------------------------------
// 测试
// ---------------------------------------------------------------------------

describe('batch-evaluation-store', () => {
  afterEach(() => {
    // 每个用例后清理 store 状态，避免互相污染
    abortBatch()
    clearFinishedBatch()
  })

  it('returns idle snapshot initially', () => {
    const snap = getBatchSnapshot()
    expect(snap.status).toBe('idle')
    expect(snap.completed).toEqual([])
    expect(snap.total).toBe(0)
    expect(snap.doneCount).toBe(0)
    expect(snap.error).toBe('')
  })

  it('runs requests serially and collects all responses', async () => {
    const r1 = makeResponse('run-1', 80)
    const r2 = makeResponse('run-2', 90)
    const r3 = makeResponse('run-3', 70)
    const fetchImpl = fakeFetchImpl([r1, r2, r3])

    const updates: number[] = []
    subscribeBatch(() => updates.push(getBatchSnapshot().doneCount))

    startBatchEvaluation([makeRequest('a'), makeRequest('b'), makeRequest('c')], {
      fetchImpl,
      failureMessage: 'failed',
    })

    // 最终状态
    await waitForSettled()
    const snap = getBatchSnapshot()
    expect(snap.status).toBe('done')
    expect(snap.doneCount).toBe(3)
    expect(snap.total).toBe(3)
    expect(snap.completed.map((r) => r.runId)).toEqual(['run-1', 'run-2', 'run-3'])
    expect(fetchImpl).toHaveBeenCalledTimes(3)
    // doneCount 单调递增（串行，不跳）
    expect(updates).toContain(1)
    expect(updates).toContain(2)
    expect(updates).toContain(3)
  })

  it('completes immediately with empty completed when given zero requests', async () => {
    const fetchImpl = fakeFetchImpl([])
    startBatchEvaluation([], { fetchImpl, failureMessage: 'failed' })
    await waitForSettled()
    const snap = getBatchSnapshot()
    expect(snap.status).toBe('done')
    expect(snap.completed).toEqual([])
    expect(snap.doneCount).toBe(0)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('stops on first error and keeps completed responses', async () => {
    const r1 = makeResponse('run-1', 80)
    const fetchImpl = fakeFetchImpl([r1, new Error('boom')])

    startBatchEvaluation(
      [makeRequest('a'), makeRequest('b'), makeRequest('c')],
      { fetchImpl, failureMessage: 'failed' },
    )
    await waitForSettled()

    const snap = getBatchSnapshot()
    expect(snap.status).toBe('error')
    expect(snap.doneCount).toBe(1)
    expect(snap.completed.map((r) => r.runId)).toEqual(['run-1'])
    // 第二个请求失败后不再发第三个
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })

  it('aborts mid-run and stops remaining requests', async () => {
    const r1 = makeResponse('run-1', 80)
    const pending = pendingFetchImpl()
    // 第一次返回 r1，第二次起永远 pending
    let callCount = 0
    const fetchImpl = vi.fn(async (_url: string, init: { signal?: AbortSignal } = {}) => {
      callCount++
      if (callCount === 1) {
        return { ok: true, json: async () => r1 } as unknown as Response
      }
      return pending(_url, init)
    }) as unknown as FetchFn

    startBatchEvaluation(
      [makeRequest('a'), makeRequest('b'), makeRequest('c')],
      { fetchImpl, failureMessage: 'failed' },
    )

    // 等第一个完成
    await waitForDoneCount(1)
    // 第二个正在 pending，abort 它
    abortBatch()
    await waitForSettled()

    const snap = getBatchSnapshot()
    expect(snap.status).toBe('aborted')
    expect(snap.doneCount).toBe(1)
    expect(snap.completed.map((r) => r.runId)).toEqual(['run-1'])
    // 第三个请求不应被发出
    expect(callCount).toBe(2)
  })

  it('refuses to start when a batch is already running', async () => {
    const r1 = makeResponse('run-1', 80)
    const r2 = makeResponse('run-2', 90)
    const fetchImpl = fakeFetchImpl([r1, r2])
    const secondFetch = vi.fn() as unknown as FetchFn

    startBatchEvaluation([makeRequest('a'), makeRequest('b')], { fetchImpl, failureMessage: 'failed' })

    // 第一个还在跑时再 start
    startBatchEvaluation([makeRequest('x')], { fetchImpl: secondFetch, failureMessage: 'failed' })

    await waitForSettled()

    // 第二次 start 被拒绝，secondFetch 从未被调用
    expect(secondFetch).not.toHaveBeenCalled()
    const snap = getBatchSnapshot()
    expect(snap.doneCount).toBe(2)
  })

  it('clearFinished resets done/error/aborted back to idle but not running', async () => {
    const r1 = makeResponse('run-1', 80)
    const fetchImpl = fakeFetchImpl([r1])
    startBatchEvaluation([makeRequest('a')], { fetchImpl, failureMessage: 'failed' })
    await waitForSettled()
    expect(getBatchSnapshot().status).toBe('done')

    clearFinishedBatch()
    const snap = getBatchSnapshot()
    expect(snap.status).toBe('idle')
    expect(snap.completed).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 异步辅助
// ---------------------------------------------------------------------------

/** 轮询直到 store 不再 running，最多 1s。 */
function waitForSettled(timeoutMs = 1000): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = Date.now()
    const tick = () => {
      if (getBatchSnapshot().status !== 'running') return resolve()
      if (Date.now() - start > timeoutMs) return reject(new Error('timeout waiting for settled'))
      setTimeout(tick, 0)
    }
    tick()
  })
}

function waitForDoneCount(n: number, timeoutMs = 1000): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = Date.now()
    const tick = () => {
      if (getBatchSnapshot().doneCount >= n) return resolve()
      if (Date.now() - start > timeoutMs) return reject(new Error(`timeout waiting doneCount=${n}`))
      setTimeout(tick, 0)
    }
    tick()
  })
}
