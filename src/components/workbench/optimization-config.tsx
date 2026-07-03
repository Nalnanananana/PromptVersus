'use client'

import { Gauge } from '@phosphor-icons/react'
import { useLocale } from '@/lib/i18n/locale-context'
import type { OptimizationBudget } from '@/lib/optimization/optimizer-types'

/**
 * OptimizationConfig —— 自动优化的预算/限制配置面板。
 *
 * 职责：让用户设置 maxRounds、maxQuestionsPerRound、maxTotalCost。
 * 状态由父组件管理，本组件是受控组件。
 */
export type OptimizationConfigProps = {
  budget: OptimizationBudget
  onChange: (budget: OptimizationBudget) => void
  disabled?: boolean
}

export function OptimizationConfigPanel({ budget, onChange, disabled }: OptimizationConfigProps) {
  const { t } = useLocale()

  return (
    <div className="grid gap-3 sm:grid-cols-2" data-testid="optimization-config">
      {/* 最大轮次 */}
      <label className="text-xs font-medium text-text-secondary">
        <span className="flex items-center gap-1">
          <Gauge size={14} weight="duotone" />
          {t('optimize.maxRounds')}
        </span>
        <select
          value={budget.maxRounds}
          onChange={(e) => onChange({ ...budget, maxRounds: Number(e.target.value) })}
          disabled={disabled}
          className="clay-input mt-1 w-full rounded-md px-3 py-2 text-sm font-medium"
          data-testid="max-rounds-select"
        >
          {[3, 5, 8, 10, 15].map((n) => (
            <option key={n} value={n}>{n} {t('optimize.rounds')}</option>
          ))}
        </select>
      </label>

      {/* 每轮题数 */}
      <label className="text-xs font-medium text-text-secondary">
        {t('optimize.questionsPerRound')}
        <select
          value={budget.maxQuestionsPerRound}
          onChange={(e) => onChange({ ...budget, maxQuestionsPerRound: Number(e.target.value) })}
          disabled={disabled}
          className="clay-input mt-1 w-full rounded-md px-3 py-2 text-sm font-medium"
          data-testid="questions-per-round-select"
        >
          {[1, 2, 3, 5, 10].map((n) => (
            <option key={n} value={n}>{n} {t('optimize.questions')}</option>
          ))}
        </select>
      </label>
    </div>
  )
}
