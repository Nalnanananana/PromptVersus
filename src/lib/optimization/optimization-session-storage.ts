/**
 * optimization-session-storage —— 优化会话的持久化读写。
 *
 * 职责：把已完成的优化会话（OptimizationSessionEntry）落盘到 localStorage，
 * 供报告页跨刷新查看。写入走 capped-storage，容量截断 + 配额降级。
 */

import { readJsonArrayFromStorage } from '@/lib/storage/safe-local-storage'
import { prependCappedEntry } from '@/lib/storage/capped-storage'
import type { OptimizationResult, OptimizationSessionEntry } from './optimizer-types'

export const OPTIMIZATION_SESSION_STORAGE_KEY = 'promptops.optimizationSessions'

/** 最多保留的优化会话数——比单次评测历史多，但仍限量防溢出。 */
export const MAX_OPTIMIZATION_SESSIONS = 20

/** 类型守卫：校验持久化条目的核心字段，坏数据被过滤。 */
export function isOptimizationSessionEntry(value: unknown): value is OptimizationSessionEntry {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    typeof item.createdAt === 'string' &&
    typeof item.promptTitle === 'string' &&
    typeof item.initialPrompt === 'string' &&
    typeof item.bestPrompt === 'string' &&
    typeof item.bestScore === 'number' &&
    Array.isArray(item.rounds)
  )
}

/** 读取全部优化会话（最新在前）。 */
export function readOptimizationSessions(): OptimizationSessionEntry[] {
  return readJsonArrayFromStorage(OPTIMIZATION_SESSION_STORAGE_KEY, isOptimizationSessionEntry)
}

/** 从一次优化结果构造归档条目。provider 只取展示标签，绝不含 apiKey。 */
export function buildSessionEntry(
  result: OptimizationResult,
  meta: { promptTitle: string; targetModel: string; judgeModel: string },
): OptimizationSessionEntry {
  return {
    id: `opt-${Date.now()}`,
    createdAt: new Date().toISOString(),
    promptTitle: meta.promptTitle,
    targetModel: meta.targetModel,
    judgeModel: meta.judgeModel,
    initialPrompt: result.rounds[0]?.promptContent ?? result.bestPrompt,
    initialScore: result.rounds[0]?.averageScore ?? 0,
    bestPrompt: result.bestPrompt,
    bestScore: result.bestScore,
    stopReason: result.stopReason,
    totalTokens: result.totalTokens,
    rounds: result.rounds,
  }
}

/** 归档一次优化会话，返回更新后的列表。 */
export function saveOptimizationSession(entry: OptimizationSessionEntry): OptimizationSessionEntry[] {
  return prependCappedEntry(
    OPTIMIZATION_SESSION_STORAGE_KEY,
    entry,
    isOptimizationSessionEntry,
    MAX_OPTIMIZATION_SESSIONS,
  )
}
