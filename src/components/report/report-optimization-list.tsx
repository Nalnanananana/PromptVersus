'use client'

import { useState } from 'react'
import { Lightning, CaretDown, CaretUp, Clock, TrendUp } from '@phosphor-icons/react'
import { useLocale } from '@/lib/i18n/locale-context'
import { ReportOptimizationDetail } from './report-optimization-detail'
import type { OptimizationSessionEntry } from '@/lib/optimization/optimizer-types'

/**
 * ReportOptimizationList —— 优化会话列表（报告页「优化会话」标签）。
 * 折叠态展示初始→最佳分与模型信息，展开态渲染完整详情。
 */
export function ReportOptimizationList({ sessions }: { sessions: OptimizationSessionEntry[] }) {
  const { t } = useLocale()
  const [expandedId, setExpandedId] = useState<string | null>(null)

  if (sessions.length === 0) {
    return (
      <div className="clay-card p-8 text-center text-sm font-medium text-text-muted">
        {t('report.optimizeEmpty')}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {sessions.map((session) => {
        const isOpen = expandedId === session.id
        const delta = session.bestScore - session.initialScore
        return (
          <article key={session.id} data-testid="optimization-card" className="clay-card overflow-visible">
            <button
              type="button"
              onClick={() => setExpandedId((prev) => (prev === session.id ? null : session.id))}
              aria-expanded={isOpen}
              className="flex w-full flex-wrap items-center gap-3 p-4 text-left"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-outline bg-paper-soft text-text-secondary">
                <Lightning size={18} weight="duotone" />
              </span>

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-base font-semibold text-ink">
                  {session.promptTitle || t('report.unnamed')}
                </h3>
                <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-normal text-text-muted">
                  <Clock size={12} weight="duotone" />
                  {new Date(session.createdAt).toLocaleString()}
                  <span className="text-outline">·</span>
                  {session.targetModel}
                  <span className="text-outline">·</span>
                  {session.rounds.length} {t('optimize.rounds')}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="flex items-center gap-1 rounded-full border border-mint/30 bg-mint-bg px-2.5 py-0.5 text-xs font-semibold text-mint">
                  <TrendUp size={13} weight="duotone" />
                  {session.initialScore} → {session.bestScore}
                  {delta > 0 && <span className="text-[10px]">(+{delta})</span>}
                </span>
              </div>

              <span className="flex h-7 w-7 items-center justify-center rounded-md border border-outline bg-paper-soft text-text-muted">
                {isOpen ? <CaretUp size={16} weight="bold" /> : <CaretDown size={16} weight="bold" />}
              </span>
            </button>

            {isOpen && (
              <div className="border-t border-outline p-4">
                <ReportOptimizationDetail session={session} />
              </div>
            )}
          </article>
        )
      })}
    </div>
  )
}
