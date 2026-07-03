'use client'

import { useMemo, useSyncExternalStore } from 'react'
import type { EvaluateAnswerRequest, EvaluateAnswerResponse } from '@/lib/evaluation/answer-evaluation-contract'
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
 * useVersus —— 对打评测 hook。
 *
 * 职责：把"两个 prompt 同题各跑一次"的编排意图粘合到 batch-evaluation-store。
 * - 输入：requestA、requestB（由调用方从 workbench 配置构造）。
 * - 调用 batch store 跑 [requestA, requestB] 串行。
 * - 完成后暴露 responseA / responseB / scoreDiff。
 * - 不管理 Prompt B 的 UI 状态（name、content），由调用方管理。
 *
 * 与 useStability 共享同一个 batch store：
 * 一次只能跑一个批量（store 拒并发），两个功能互斥，由 workbench 模式切换保证。
 */
export type VersusResult = {
  responseA: EvaluateAnswerResponse
  responseB: EvaluateAnswerResponse
  /** A 分 - B 分，正值表示 A 更好。 */
  scoreDiff: number
}

export type UseVersusReturn = {
  running: boolean
  doneCount: number
  total: number
  /** 对打完成后的结果（两边都跑完才有值）。 */
  result: VersusResult | null
  error: string
  hasResults: boolean
  run: (requestA: EvaluateAnswerRequest, requestB: EvaluateAnswerRequest) => void
  abort: () => void
  clear: () => void
}

export function useVersus(options?: { fetchImpl?: FetchFn }): UseVersusReturn {
  const { t } = useLocale()
  const snapshot = useSyncExternalStore(subscribeBatch, getBatchSnapshot, getBatchSnapshot)

  const running = snapshot.status === 'running'
  const hasResults = snapshot.completed.length > 0 && snapshot.status !== 'idle'

  // 对打结果：两个都完成才能比较
  const result = useMemo<VersusResult | null>(() => {
    if (snapshot.completed.length < 2) return null
    const responseA = snapshot.completed[0]
    const responseB = snapshot.completed[1]
    return {
      responseA,
      responseB,
      scoreDiff: responseA.judgeResult.totalScore - responseB.judgeResult.totalScore,
    }
  }, [snapshot.completed])

  function run(requestA: EvaluateAnswerRequest, requestB: EvaluateAnswerRequest) {
    startBatchEvaluation([requestA, requestB], {
      fetchImpl: options?.fetchImpl,
      failureMessage: t('versus.failed'),
    })
  }

  return {
    running,
    doneCount: snapshot.doneCount,
    total: snapshot.total,
    result,
    error: snapshot.error,
    hasResults,
    run,
    abort: abortBatch,
    clear: clearFinishedBatch,
  }
}
