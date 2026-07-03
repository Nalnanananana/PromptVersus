/**
 * 稳定性统计聚合函数。
 *
 * 对同一 prompt 的多次评测总分进行聚合，计算平均值、极差等指标，
 * 并根据极差给出稳定性标签（stable / variable / unstable）。
 *
 * 纯函数，无副作用，不依赖任何外部模块。
 */

/** 单次评测结果（输入项） */
interface StabilityRun {
  totalScore: number
}

/** 稳定性聚合统计结果（输出） */
export interface StabilityStats {
  /** 评测次数 */
  runCount: number
  /** 平均分，四舍五入到整数；0 次时为 null */
  averageScore: number | null
  /** 最低分；0 次时为 null */
  minScore: number | null
  /** 最高分；0 次时为 null */
  maxScore: number | null
  /** 极差 = max - min；0 次时为 null */
  spread: number | null
  /** 稳定性标签 */
  stabilityLabel: 'unknown' | 'stable' | 'variable' | 'unstable'
}

/**
 * 将多次评测的 totalScore 聚合为稳定性统计。
 *
 * 规则：
 * - 0 次时所有数值字段为 null，label 为 'unknown'。
 * - spread <= 5 → 'stable'
 * - 6 <= spread <= 10 → 'variable'
 * - spread > 10 → 'unstable'
 *
 * @param runs 每次评测的 { totalScore } 列表
 * @returns 聚合后的稳定性统计
 */
export function aggregateStability(
  runs: StabilityRun[],
): StabilityStats {
  if (runs.length === 0) {
    return {
      runCount: 0,
      averageScore: null,
      minScore: null,
      maxScore: null,
      spread: null,
      stabilityLabel: 'unknown',
    }
  }

  const scores = runs.map((r) => r.totalScore)
  const min = Math.min(...scores)
  const max = Math.max(...scores)
  const average = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
  const spread = max - min

  let stabilityLabel: StabilityStats['stabilityLabel']
  if (spread <= 5) {
    stabilityLabel = 'stable'
  } else if (spread <= 10) {
    stabilityLabel = 'variable'
  } else {
    stabilityLabel = 'unstable'
  }

  return {
    runCount: runs.length,
    averageScore: average,
    minScore: min,
    maxScore: max,
    spread,
    stabilityLabel,
  }
}