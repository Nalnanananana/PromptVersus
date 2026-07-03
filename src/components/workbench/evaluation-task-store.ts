'use client'

import type { EvaluateAnswerRequest, EvaluateAnswerResponse, FetchFn } from '@/lib/evaluation/answer-evaluation-contract'

/**
 * 评测任务单例 store —— 把「正在进行的评测」从组件生命周期里提升到模块级，
 * 让用户切换路由/卸载工作台后，fetch 仍然继续，回来时能直接看到「评测中」与最终结果。
 *
 * 设计要点：
 * - 模块级单例 `currentTask` 持有 in-flight Promise 与状态快照，组件卸载不影响它。
 * - 通过 `useSyncExternalStore` 订阅，状态变化时触发 React 更新。
 * - 只保活当前会话（内存），不做跨标签页/落盘持久化（KISS，符合本次需求）。
 */

export type EvaluationTaskStatus = 'idle' | 'running' | 'success' | 'error'

export type EvaluationTaskSnapshot = {
  status: EvaluationTaskStatus
  response: EvaluateAnswerResponse | null
  error: string
}

const IDLE_SNAPSHOT: EvaluationTaskSnapshot = {
  status: 'idle',
  response: null,
  error: '',
}

type Listener = () => void

type RunningTask = {
  requestId: string
  promise: Promise<void>
  abortController: AbortController
}

let currentSnapshot: EvaluationTaskSnapshot = IDLE_SNAPSHOT
let currentTask: RunningTask | null = null
const listeners = new Set<Listener>()

function emit() {
  for (const listener of listeners) listener()
}

function setSnapshot(next: EvaluationTaskSnapshot) {
  currentSnapshot = next
  emit()
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getSnapshot(): EvaluationTaskSnapshot {
  return currentSnapshot
}

/**
 * 发起一次评测。立即进入 running，fetch 完成后写入 success/error。
 * 若已有任务在跑，直接返回（避免并发评测把状态机打乱）。
 */
export function startEvaluation(
  request: EvaluateAnswerRequest,
  options: {
    fetchImpl?: FetchFn,
    failureMessage: string,
    onSuccess?: (response: EvaluateAnswerResponse) => void,
  },
): void {
  if (currentTask) return

  const requestId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `run-${Date.now()}-${Math.random().toString(36).slice(2)}`

  const abortController = new AbortController()
  const fetchImpl: FetchFn = options.fetchImpl ?? (fetch as unknown as FetchFn)

  setSnapshot({ status: 'running', response: null, error: '' })

  const promise = runEvaluationRequest(
    requestId,
    request,
    fetchImpl,
    options.failureMessage,
    abortController.signal,
    options.onSuccess,
  )
    .then(() => undefined)
    .catch(() => undefined)

  currentTask = { requestId, promise, abortController }
}

async function runEvaluationRequest(
  requestId: string,
  request: EvaluateAnswerRequest,
  fetchImpl: FetchFn,
  failureMessage: string,
  signal: AbortSignal,
  onSuccess?: (response: EvaluateAnswerResponse) => void,
): Promise<void> {
  try {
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
    const response = data as EvaluateAnswerResponse
    onSuccess?.(response)
    setSnapshot({ status: 'success', response, error: '' })
  } catch (err) {
    if (signal.aborted) return
    setSnapshot({
      status: 'error',
      response: null,
      error: err instanceof Error ? err.message : failureMessage,
    })
  } finally {
    if (currentTask?.requestId === requestId) currentTask = null
  }
}

/**
 * 用户主动取消（预留接口，第一版 UI 不接入按钮）。
 */
export function abort(): void {
  if (!currentTask) return
  currentTask.abortController.abort()
  currentTask = null
  setSnapshot(IDLE_SNAPSHOT)
}

/**
 * 清除已结束的任务状态（success / error），回到 idle。
 * 不能清除 running 中的任务。
 */
export function clearFinished(): void {
  if (currentTask) return
  if (currentSnapshot.status === 'idle') return
  setSnapshot(IDLE_SNAPSHOT)
}
