'use client'

import { CircleNotch } from '@phosphor-icons/react'
import { useLocale } from '@/lib/i18n/locale-context'
import type { OptimizationSnapshot } from '@/lib/optimization/optimizer-types'

/**
 * OptimizationProgress —— 优化运行中的实时进度条。
 *
 * 展示：当前轮次/总轮次、当前最佳分、已用花费、已用 token。
 */
export type OptimizationProgressProps = {
  snapshot: OptimizationSnapshot
}

export function OptimizationProgress({ snapshot }: OptimizationProgressProps) {
  const { t } = useLocale()
  const progress = snapshot.totalRounds > 0
    ? Math.round((snapshot.currentRound / snapshot.totalRounds) * 100)
    : 0

  return (
    <div className="clay-card p-4" data-testid="optimization-progress">
      <div className="flex items-center gap-2">
        <CircleNotch size={18} weight="bold" className="animate-spin text-orange" />
        <span className="text-sm font-semibold text-ink">
          {t('optimize.running')}
        </span>
      </div>

      {/* 进度条 */}
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-paper-soft border border-outline">
        <div
          className="h-full rounded-full bg-gradient-to-r from-mint to-blue transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* 指标 */}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div className="text-center">
          <p className="text-lg font-bold text-ink">{snapshot.currentRound}/{snapshot.totalRounds}</p>
          <p className="text-xs text-text-muted">{t('optimize.roundProgress')}</p>
        </div>
        <div className="text-center">
          <p className="text-lg font-bold text-mint">{snapshot.bestScore}</p>
          <p className="text-xs text-text-muted">{t('optimize.bestScore')}</p>
        </div>
        <div className="text-center">
          <p className="text-lg font-bold text-ink">{snapshot.accumulatedTokens.toLocaleString()}</p>
          <p className="text-xs text-text-muted">{t('optimize.tokensUsed')}</p>
        </div>
      </div>
    </div>
  )
}
