'use client'

import { useMemo, useSyncExternalStore } from 'react'
import type { EvaluateAnswerRequest } from '@/lib/evaluation/answer-evaluation-contract'
import { aggregateStability, type StabilityStats } from '@/lib/evaluation/stability-stats'
import { useLocale } from '@/lib/i18n/locale-context'
import {
  abortBatch,
  clearFinishedBatch,
  getBatchSnapshot,
  startBatchEvaluation,
  subscribeBatch,
  type FetchFn,
} from './batch-evaluation-store'

/**
 * useStability —— 稳定性评测 hook。
 *
 * 职责：把"跑 N 次同一 request"的编排意图和"聚合统计"粘合起来。
 * - 输入：一个 EvaluateAnswerRequest（从主工作台构造）+ 重复次数 repeats。
 * - 调用 batch-evaluation-store 跑 N 个相同 request。
 * - 批量完成后用 aggregateStability 计算统计。
 * - 暴露进度、统计、abort、clear。
 *
 * 不管理 repeats 状态本身（由调用方 / 配置区管理），只消费它。
 */
export type UseStabilityReturn = {
  /** 是否正在运行稳定性评测。 */
  running: boolean
  /** 进度：已完成 / 总数。 */
  doneCount: number
  total: number
  /** 批量完成后的聚合统计（running 时也可能有部分数据）。 */
  stats: StabilityStats | null
  /** 每次评测的分数列表（按完成顺序）。 */
  scores: number[]
  /** 批量执行中的错误信息。 */
  error: string
  /** 是否有已完成的结果可展示（done/error/aborted 且 completed > 0）。 */
  hasResults: boolean
  /** 发起稳定性评测。 */
  run: (request: EvaluateAnswerRequest, repeats: number) => void
  /** 中止正在跑的批量。 */
  abort: () => void
  /** 清除已完成的批量结果，回到 idle。 */
  clear: () => void
}

export function useStability(options?: { fetchImpl?: FetchFn }): UseStabilityReturn {
  const { t } = useLocale()
  const snapshot = useSyncExternalStore(subscribeBatch, getBatchSnapshot, getBatchSnapshot)

  const running = snapshot.status === 'running'
  const hasResults = snapshot.completed.length > 0 && snapshot.status !== 'idle'

  // 聚合统计：仅在批量非 idle 且有已完成结果时计算。
  // useMemo 依赖 completed 引用（batch-evaluation-store 每次 setSnapshot 都产出新数组）。
  const stats = useMemo<StabilityStats | null>(() => {
    if (snapshot.status === 'idle' || snapshot.completed.length === 0) return null
    return aggregateStability(
      snapshot.completed.map((r) => ({ totalScore: r.judgeResult.totalScore })),
    )
  }, [snapshot.status, snapshot.completed])

  // 分数列表：从 completed 响应中提取 totalScore
  const scores = useMemo(
    () => snapshot.completed.map((r) => r.judgeResult.totalScore),
    [snapshot.completed],
  )

  function run(request: EvaluateAnswerRequest, repeats: number) {
    const clampedRepeats = Math.max(1, Math.min(5, Math.round(repeats)))
    // 构造 N 个相同的 request
    const requests = Array.from({ length: clampedRepeats }, () => request)
    startBatchEvaluation(requests, {
      fetchImpl: options?.fetchImpl,
      failureMessage: t('stability.failed'),
    })
  }

  return {
    running,
    doneCount: snapshot.doneCount,
    total: snapshot.total,
    stats,
    scores,
    error: snapshot.error,
    hasResults,
    run,
    abort: abortBatch,
    clear: clearFinishedBatch,
  }
}
