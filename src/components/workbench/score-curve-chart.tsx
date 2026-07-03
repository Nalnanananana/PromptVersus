'use client'

import { useLocale } from '@/lib/i18n/locale-context'

/**
 * ScoreCurveChart —— 分数曲线坐标轴图。
 *
 * 以首轮分数为基准（0），每轮显示相对首轮的增减（-100~+100）。
 * 正值向上绿色，负值向下红色，0 线居中。
 * 柱体高度按 max(|delta|, 1) 归一化，避免全平时除零。
 */
export function ScoreCurveChart({ scores }: { scores: number[] }) {
  const { t } = useLocale()

  if (scores.length === 0) return null

  const baseline = scores[0]
  const deltas = scores.map((s) => s - baseline)
  const hasVariation = deltas.some((d) => d !== 0)
  const maxAbsDelta = Math.max(...deltas.map(Math.abs), 1)

  // 无变化时切换为绝对分数模式（0~100），让用户能看到分数位置。
  if (!hasVariation) {
    return (
      <div className="space-y-1">
        <div className="flex gap-2">
          <div className="flex w-8 shrink-0 flex-col justify-between text-right text-[10px] font-medium text-text-muted" style={{ height: 80 }}>
            <span>100</span>
            <span>50</span>
            <span>0</span>
          </div>
          <div className="relative flex-1" style={{ height: 80 }}>
            <div className="flex h-full items-end gap-1">
              {scores.map((score, index) => (
                <div key={index} className="group relative flex-1 self-stretch">
                  <div
                    className="absolute bottom-0 left-0 right-0 rounded-t-sm bg-mint"
                    style={{ height: `${score}%` }}
                  />
                  <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1 whitespace-nowrap rounded bg-ink px-1.5 py-0.5 text-[10px] font-medium text-paper opacity-0 transition-opacity group-hover:opacity-100">
                    R{index + 1}: {score}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="ml-10 flex justify-between text-[10px] text-text-muted">
          <span>{t('optimize.round')} 1</span>
          {scores.length > 1 && <span>{t('optimize.round')} {scores.length}</span>}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      {/* Y 轴标签 + 图表区 */}
      <div className="flex gap-2">
        {/* Y 轴 */}
        <div className="flex w-8 shrink-0 flex-col justify-between text-right text-[10px] font-medium text-text-muted" style={{ height: 100 }}>
          <span>+{maxAbsDelta}</span>
          <span>0</span>
          <span>-{maxAbsDelta}</span>
        </div>

        {/* 图表 */}
        <div className="relative flex-1" style={{ height: 100 }}>
          {/* 0 基准线 */}
          <div className="absolute left-0 right-0 top-1/2 border-t border-dashed border-text-muted/30" />

          {/* 柱体容器 */}
          <div className="flex h-full items-center gap-1">
            {deltas.map((delta, index) => {
              const pct = (Math.abs(delta) / maxAbsDelta) * 50
              const isPositive = delta >= 0
              const isBest = scores[index] === Math.max(...scores)
              // 最小可见高度：delta=0 时给 2px，确保首轮和平分轮也有视觉标记
              const minHeight = delta === 0 ? '2px' : undefined
              const computedHeight = delta === 0 ? undefined : `${pct}%`

              return (
                <div
                  key={index}
                  className="group relative flex-1 self-stretch"
                >
                  {/* 柱体 */}
                  <div
                    className={`absolute left-0 right-0 rounded-sm transition-all ${
                      isBest
                        ? isPositive ? 'bg-mint' : 'bg-rose'
                        : isPositive ? 'bg-mint/50' : 'bg-rose/50'
                    }`}
                    style={
                      isPositive
                        ? { bottom: '50%', height: computedHeight, minHeight }
                        : { top: '50%', height: computedHeight, minHeight }
                    }
                  />

                  {/* hover 提示 */}
                  <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1 whitespace-nowrap rounded bg-ink px-1.5 py-0.5 text-[10px] font-medium text-paper opacity-0 transition-opacity group-hover:opacity-100">
                    R{index + 1}: {scores[index]} ({delta >= 0 ? '+' : ''}{delta})
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* X 轴标签 */}
      <div className="ml-10 flex justify-between text-[10px] text-text-muted">
        <span>{t('optimize.round')} 1</span>
        {scores.length > 1 && <span>{t('optimize.round')} {scores.length}</span>}
      </div>
    </div>
  )
}
