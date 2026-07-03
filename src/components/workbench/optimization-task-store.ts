'use client'

/**
 * optimization-task-store —— 自动优化的长任务 store。
 *
 * 设计与 evaluation-task-store / batch-evaluation-store 一致：
 * - 模块级单例 + useSyncExternalStore。
 * - 切换路由不影响在跑的优化循环。
 * - 一次只允许一个优化任务（拒绝并发）。
 * - 每轮完成时更新快照，UI 实时展示进度。
 */

import type { FetchFn } from '@/lib/evaluation/answer-evaluation-contract'
import type {
  OptimizationConfig,
  OptimizationRound,
  OptimizationSnapshot,
  OptimizationStatus,
} from '@/lib/optimization/optimizer-types'
import { runOptimization } from '@/lib/optimization/optimizer'
import { buildSessionEntry, saveOptimizationSession } from '@/lib/optimization/optimization-session-storage'

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

const IDLE_SNAPSHOT: OptimizationSnapshot = {
  status: 'idle',
  currentRound: 0,
  totalRounds: 0,
  bestScore: 0,
  bestPrompt: '',
  accumulatedTokens: 0,
  rounds: [],
  error: '',
}

type Listener = () => void

type RunningOptimization = {
  abortController: AbortController
}

let currentSnapshot: OptimizationSnapshot = IDLE_SNAPSHOT
let currentRun: RunningOptimization | null = null
const listeners = new Set<Listener>()

function emit() {
  for (const listener of listeners) listener()
}

function setSnapshot(next: OptimizationSnapshot) {
  currentSnapshot = next
  emit()
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function subscribeOptimization(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getOptimizationSnapshot(): OptimizationSnapshot {
  return currentSnapshot
}

/**
 * 启动优化循环。若已有优化在跑则忽略。
 */
export function startOptimization(
  config: OptimizationConfig,
  options: { fetchImpl?: FetchFn } = {},
): void {
  if (currentRun) return

  const abortController = new AbortController()
  currentRun = { abortController }

  setSnapshot({
    ...IDLE_SNAPSHOT,
    status: 'running',
    totalRounds: config.budget.maxRounds,
    bestPrompt: config.initialPrompt,
  })

  // 异步执行，不 await
  executeOptimization(config, options.fetchImpl, currentRun)
    .then(() => undefined)
    .catch(() => undefined)
}

/**
 * 中止正在运行的优化循环。
 */
export function abortOptimization(): void {
  if (!currentRun) return
  currentRun.abortController.abort()
  currentRun = null
  if (currentSnapshot.status === 'running') {
    setSnapshot({
      ...currentSnapshot,
      status: 'aborted',
    })
  }
}

/**
 * 清除已结束的优化状态，回到 idle。运行中的不能清。
 */
export function clearOptimization(): void {
  if (currentRun) return
  if (currentSnapshot.status === 'idle') return
  setSnapshot(IDLE_SNAPSHOT)
}

// ---------------------------------------------------------------------------
// Internal
// ---------------------------------------------------------------------------

async function executeOptimization(
  config: OptimizationConfig,
  fetchImpl: FetchFn | undefined,
  controller: RunningOptimization,
): Promise<void> {
  try {
    const result = await runOptimization(config, {
      fetchImpl,
      signal: controller.abortController.signal,
      onRoundComplete: (round: OptimizationRound) => {
        // 每轮完成时更新快照
        const accTokens = currentSnapshot.accumulatedTokens + round.tokenCount
        const bestScore = Math.max(currentSnapshot.bestScore, round.averageScore)
        const bestPrompt = round.averageScore >= currentSnapshot.bestScore
          ? round.promptContent
          : currentSnapshot.bestPrompt

        setSnapshot({
          ...currentSnapshot,
          currentRound: round.round,
          bestScore,
          bestPrompt,
          accumulatedTokens: accTokens,
          rounds: [...currentSnapshot.rounds, round],
        })
      },
    })

    // 运行结束
    currentRun = null
    const finalStatus: OptimizationStatus = result.stopReason === 'error' ? 'error'
      : result.stopReason === 'aborted' ? 'aborted'
        : 'done'

    setSnapshot({
      status: finalStatus,
      currentRound: result.rounds.length,
      totalRounds: config.budget.maxRounds,
      bestScore: result.bestScore,
      bestPrompt: result.bestPrompt,
      accumulatedTokens: result.totalTokens,
      rounds: result.rounds,
      error: result.error ?? '',
    })

    // 正常完成（含早停/满轮/预算停）且至少跑了一轮时归档，供报告页跨刷新查看。
    // aborted/error 不归档：结果不完整，留存反而误导。
    if (finalStatus === 'done' && result.rounds.length > 0) {
      saveOptimizationSession(
        buildSessionEntry(result, {
          promptTitle: config.initialPromptTitle,
          targetModel: config.targetProvider.name,
          judgeModel: config.judgeProvider.name,
        }),
      )
    }
  } catch (err) {
    currentRun = null
    setSnapshot({
      ...currentSnapshot,
      status: 'error',
      error: err instanceof Error ? err.message : '优化过程中发生未知错误',
    })
  }
}
