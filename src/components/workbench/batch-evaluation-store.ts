'use client'

import type { EvaluateAnswerRequest, EvaluateAnswerResponse, FetchFn } from '@/lib/evaluation/answer-evaluation-contract'

// Re-export FetchFn 供 hook 和 test 引用，避免它们需要直接依赖 contract
export type { FetchFn }

/**
 * 批量评测 store —— 用给定的多个 EvaluateAnswerRequest 串行跑评测，
 * 逐条汇报进度，支持随时 abort。
 *
 * 设计与 evaluation-task-store 一致的模块级单例 + useSyncExternalStore：
 * - 切换路由/卸载组件不影响在跑的批量任务。
 * - 单例一次只允许一个批量任务在跑（拒绝并发批量，避免状态机混乱）。
 * - 串行执行（非并发）：批量层保持简单、成本可控，target/judge provider 自己已有并发管理。
 *
 * 职责单一：只做"按序跑一组 request、收结果、汇报进度、可中止"，
 * 不关心这组 request 是"稳定性（同一 prompt 多次）"还是"对打（两个不同 prompt）"。
 */
export type BatchEvaluationStatus = 'idle' | 'running' | 'done' | 'error' | 'aborted'

export type BatchEvaluationSnapshot = {
  status: BatchEvaluationStatus
  /** 已完成的评测结果，按完成顺序排列。 */
  completed: EvaluateAnswerResponse[]
  /** 停止时的错误信息（status=error 时有值）。 */
  error: string
  /** 本批总请求数。 */
  total: number
  /** 已完成数（等于 completed.length，单独暴露便于 UI 进度条）。 */
  doneCount: number
}

const IDLE_SNAPSHOT: BatchEvaluationSnapshot = {
  status: 'idle',
  completed: [],
  error: '',
  total: 0,
  doneCount: 0,
}

type Listener = () => void

type RunningBatch = {
  /** 当前批量任务的递增 id，用来识别过期回调。 */
  batchId: number
  /** 触发中止用的控制器。 */
  abortController: AbortController
}

let currentSnapshot: BatchEvaluationSnapshot = IDLE_SNAPSHOT
let currentBatch: RunningBatch | null = null
const listeners = new Set<Listener>()

function emit() {
  for (const listener of listeners) listener()
}

function setSnapshot(next: BatchEvaluationSnapshot) {
  currentSnapshot = next
  emit()
}

export function subscribeBatch(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getBatchSnapshot(): BatchEvaluationSnapshot {
  return currentSnapshot
}

/** 因 abort 而中止的 fetch 会抛 AbortError，这里统一识别。 */
function isAbortError(err: unknown): boolean {
  return (
    err instanceof DOMException && err.name === 'AbortError'
  ) || (
    err instanceof Error && (err.name === 'AbortError' || /aborted/i.test(err.message))
  )
}

/**
 * 启动一批评测。立即进入 running，逐条跑，全部完成写 done；首错写 error 并停止后续；abort 写 aborted。
 * 若已有批量在跑，直接忽略新的 start（拒绝并发批量）。
 */
export function startBatchEvaluation(
  requests: EvaluateAnswerRequest[],
  options: {
    fetchImpl?: FetchFn
    failureMessage: string
  },
): void {
  if (currentBatch) return

  const fetchImpl: FetchFn = options.fetchImpl ?? (fetch as unknown as FetchFn)
  const batchId = Date.now() + Math.random()
  const abortController = new AbortController()

  currentBatch = { batchId, abortController }
  setSnapshot({
    status: 'running',
    completed: [],
    error: '',
    total: requests.length,
    doneCount: 0,
  })

  // 异步执行，不 await：调用方立即拿到 running 状态
  runBatchSerial(batchId, requests, fetchImpl, options.failureMessage, abortController.signal)
    .then(() => undefined)
    .catch(() => undefined)
}

/** 串行执行所有 request；任一 abort/失败则停止后续。 */
async function runBatchSerial(
  batchId: number,
  requests: EvaluateAnswerRequest[],
  fetchImpl: FetchFn,
  failureMessage: string,
  signal: AbortSignal,
): Promise<void> {
  const completed: EvaluateAnswerResponse[] = []

  try {
    for (const request of requests) {
      // 启动前先检查是否已被 abort（abort 可能在两次请求之间发生）
      if (signal.aborted) {
        finishBatch(batchId, { status: 'aborted', completed, error: '' })
        return
      }

      const response = await runOne(request, fetchImpl, failureMessage, signal)

      // runOne 抛错时进入 catch；走到这里说明成功
      completed.push(response)
      setSnapshot({
        status: 'running',
        completed: [...completed],
        error: '',
        total: requests.length,
        doneCount: completed.length,
      })
    }

    finishBatch(batchId, { status: 'done', completed, error: '' })
  } catch (err) {
    if (signal.aborted || isAbortError(err)) {
      finishBatch(batchId, { status: 'aborted', completed, error: '' })
    } else {
      finishBatch(batchId, {
        status: 'error',
        completed,
        error: err instanceof Error ? err.message : failureMessage,
      })
    }
  }
}

/** 跑一次评测请求：POST /api/evaluate-answer。 */
async function runOne(
  request: EvaluateAnswerRequest,
  fetchImpl: FetchFn,
  failureMessage: string,
  signal: AbortSignal,
): Promise<EvaluateAnswerResponse> {
  const res = await fetchImpl('/api/evaluate-answer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
    signal,
  })
  const data: EvaluateAnswerResponse | { error?: string } = await res.json()
  if (!res.ok) {
    throw new Error('error' in data && data.error ? data.error : failureMessage)
  }
  return data as EvaluateAnswerResponse
}

/** 统一收尾：只有当前批量的回调才允许写最终状态，避免旧批量覆盖新批量。 */
function finishBatch(
  batchId: number,
  final: { status: BatchEvaluationStatus; completed: EvaluateAnswerResponse[]; error: string },
): void {
  if (currentBatch?.batchId !== batchId) return
  currentBatch = null
  setSnapshot({
    status: final.status,
    completed: final.completed,
    error: final.error,
    total: final.completed.length,
    doneCount: final.completed.length,
  })
}

/**
 * 主动中止正在跑的批量：触发当前 fetch 的 AbortController，
 * 并标记状态为 aborted（保留已完成的 completed）。
 */
export function abortBatch(): void {
  if (!currentBatch) return
  currentBatch.abortController.abort()
  // 不在这里直接设 aborted，留给 runBatchSerial 的 catch/fetch reject 链路统一收尾，
  // 这样 completed 列表和 status 的写入是单点的，避免竞态。
}

/**
 * 把已结束（done/error/aborted）的批量状态清回 idle。
 * running 中的批量不能清。
 */
export function clearFinishedBatch(): void {
  if (currentBatch) return
  if (currentSnapshot.status === 'idle') return
  setSnapshot(IDLE_SNAPSHOT)
}