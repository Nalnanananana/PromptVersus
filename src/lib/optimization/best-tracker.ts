/**
 * best-tracker —— 纯函数模块，追踪优化循环中的历史最佳 prompt 与分数。
 *
 * 职责：
 * - 记录每轮分数，维护历史最高分和对应 prompt。
 *
 * 无副作用，不依赖任何外部状态。
 */

/** 历史最佳记录。 */
export type BestRecord = {
  round: number
  score: number
  prompt: string
}

export type BestTracker = {
  /** 记录本轮结果。score >= 当前最佳时更新最佳。 */
  record: (round: number, score: number, prompt: string) => void
  /** 获取当前最佳记录，无记录时返回 null。 */
  best: () => BestRecord | null
}

/**
 * 创建一个 best tracker 实例。
 *
 * 同分时取后者（更新的 prompt 版本在其他维度可能更好）。
 */
export function createBestTracker(): BestTracker {
  let bestRecord: BestRecord | null = null

  return {
    record(round: number, score: number, prompt: string) {
      if (bestRecord === null || score >= bestRecord.score) {
        bestRecord = { round, score, prompt }
      }
    },

    best() {
      return bestRecord
    },
  }
}
