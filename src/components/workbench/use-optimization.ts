'use client'

import { useSyncExternalStore } from 'react'
import type { OptimizationConfig, OptimizationSnapshot } from '@/lib/optimization/optimizer-types'
import type { FetchFn } from '@/lib/evaluation/answer-evaluation-contract'
import {
  abortOptimization,
  clearOptimization,
  getOptimizationSnapshot,
  startOptimization,
  subscribeOptimization,
} from './optimization-task-store'

/**
 * useOptimization —— 自动优化闭环的 React hook。
 *
 * 职责：桥接 optimization-task-store 与 UI，暴露启动/中止/清除接口。
 * 不管理配置状态本身（由调用方 / 配置区管理），只消费它。
 */
export type UseOptimizationReturn = {
  /** 当前快照（status、进度、结果等）。 */
  snapshot: OptimizationSnapshot
  /** 是否正在运行。 */
  running: boolean
  /** 是否有可展示的结果。 */
  hasResults: boolean
  /** 启动优化。 */
  start: (config: OptimizationConfig) => void
  /** 中止优化。 */
  abort: () => void
  /** 清除结果回到 idle。 */
  clear: () => void
}

export function useOptimization(options?: { fetchImpl?: FetchFn }): UseOptimizationReturn {
  const snapshot = useSyncExternalStore(subscribeOptimization, getOptimizationSnapshot, getOptimizationSnapshot)

  const running = snapshot.status === 'running'
  const hasResults = snapshot.rounds.length > 0 && snapshot.status !== 'idle'

  function start(config: OptimizationConfig) {
    startOptimization(config, { fetchImpl: options?.fetchImpl })
  }

  return {
    snapshot,
    running,
    hasResults,
    start,
    abort: abortOptimization,
    clear: clearOptimization,
  }
}
