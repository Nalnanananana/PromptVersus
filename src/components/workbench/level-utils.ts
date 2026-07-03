/**
 * 评级 → 徽章样式映射
 *
 * Linear 风：浅底 + 语义前景色（细边由消费处统一加），保证对比度与克制感。
 * - 优秀 / Excellent → 绿
 * - 良好 / Good      → 蓝
 * - 一般 / Average   → 橙
 * - 其他              → 红
 *
 * 被 workbench-results、workbench-history、report-archive 共享，避免 DRY 违规。
 */
export function levelBadgeClass(level: string): string {
  const lower = level.toLowerCase()
  if (lower.includes('优秀') || lower.includes('excellent'))
    return 'bg-mint-bg text-mint'
  if (lower.includes('良好') || lower.includes('good'))
    return 'bg-sky-bg text-sky'
  if (lower.includes('一般') || lower.includes('average'))
    return 'bg-orange-bg text-orange-deep'
  return 'bg-rose-bg text-rose'
}

/**
 * 分数 → 文字颜色映射
 *
 * >=80 mint, >=50 orange, <50 rose
 */
export function scoreColorClass(score: number): string {
  if (score >= 80) return 'text-mint'
  if (score >= 50) return 'text-orange'
  return 'text-rose'
}
