'use client'

import { Gauge, TrendUp, TrendDown, Equals } from '@phosphor-icons/react'
import type { StabilityStats } from '@/lib/evaluation/stability-stats'
import { useLocale } from '@/lib/i18n/locale-context'
import { scoreColorClass } from './level-utils'

/**
 * StabilityResults —— 稳定性评测结果展示。
 *
 * 展示 N 次评测的聚合统计：平均分、极差、稳定性标签，
 * 以及每次评测的分数列表（简洁条形）。
 */
type StabilityResultsProps = {
  stats: StabilityStats
  /** 每次评测的单独分数（按执行顺序）。 */
  scores: number[]
  /** 当前进度信息（running 时显示）。 */
  progress?: { doneCount: number; total: number }
}

const LABEL_CLASS: Record<string, string> = {
  stable: 'text-mint',
  variable: 'text-orange',
  unstable: 'text-rose',
  unknown: 'text-text-muted',
}

const LABEL_ICON: Record<string, typeof Equals> = {
  stable: Equals,
  variable: TrendUp,
  unstable: TrendDown,
  unknown: Gauge,
}

const LABEL_KEY: Record<string, string> = {
  stable: 'stability.labelStable',
  variable: 'stability.labelVariable',
  unstable: 'stability.labelUnstable',
  unknown: 'stability.labelUnknown',
}

export function StabilityResults({ stats, scores, progress }: StabilityResultsProps) {
  const { t } = useLocale()
  const LabelIcon = LABEL_ICON[stats.stabilityLabel] ?? Gauge

  return (
    <div className="space-y-4" data-testid="stability-results">
      {/* 进度条（running 时显示） */}
      {progress && progress.doneCount < progress.total && (
        <div className="flex items-center gap-2 text-xs text-text-secondary">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange" />
          {t('stability.progress', { done: progress.doneCount, total: progress.total })}
        </div>
      )}

      {/* 聚合卡片 */}
      <div className="clay-card p-4">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
          <Gauge size={16} weight="duotone" className="text-text-muted" />
          {t('stability.title')}
        </h3>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {/* 平均分 */}
          <div className="rounded-lg border border-outline bg-paper-soft p-3 text-center">
            <p className="text-[11px] font-medium text-text-muted">{t('stability.averageScore')}</p>
            <p className={`mt-1 text-xl font-semibold ${scoreColorClass(stats.averageScore ?? 0)}`}>
              {stats.averageScore ?? '—'}
            </p>
          </div>

          {/* 极差 */}
          <div className="rounded-lg border border-outline bg-paper-soft p-3 text-center">
            <p className="text-[11px] font-medium text-text-muted">{t('stability.spread')}</p>
            <p className="mt-1 text-xl font-semibold text-ink">
              {stats.spread ?? '—'}
            </p>
          </div>

          {/* 最低/最高 */}
          <div className="rounded-lg border border-outline bg-paper-soft p-3 text-center">
            <p className="text-[11px] font-medium text-text-muted">{t('stability.minMax')}</p>
            <p className="mt-1 text-base font-semibold text-ink">
              {stats.minScore ?? '—'} / {stats.maxScore ?? '—'}
            </p>
          </div>

          {/* 稳定性标签 */}
          <div className="rounded-lg border border-outline bg-paper-soft p-3 text-center">
            <p className="text-[11px] font-medium text-text-muted">{t('stability.label')}</p>
            <p className={`mt-1 flex items-center justify-center gap-1 text-base font-semibold ${LABEL_CLASS[stats.stabilityLabel]}`}>
              <LabelIcon size={16} weight="bold" />
              {t(LABEL_KEY[stats.stabilityLabel] as Parameters<typeof t>[0])}
            </p>
          </div>
        </div>
      </div>

      {/* 每次分数列表 */}
      {scores.length > 0 && (
        <div className="clay-card p-4">
          <h3 className="mb-2 text-sm font-semibold text-ink">{t('stability.scoreList')}</h3>
          <div className="flex flex-wrap gap-2">
            {scores.map((score, i) => (
              <span
                key={i}
                className={`rounded-md border border-outline bg-paper-soft px-2.5 py-1 text-sm font-medium ${scoreColorClass(score)}`}
              >
                #{i + 1}: {score}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
