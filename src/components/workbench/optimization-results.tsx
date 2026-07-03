'use client'

import { Trophy, Copy, CaretDown, CaretRight } from '@phosphor-icons/react'
import { useState } from 'react'
import { useLocale } from '@/lib/i18n/locale-context'
import { ReasoningPanel } from './reasoning-panel'
import { ScoreCurveChart } from './score-curve-chart'
import type { OptimizationSnapshot, OptimizationRound } from '@/lib/optimization/optimizer-types'

/**
 * OptimizationResults —— 优化完成后的结果展示。
 *
 * 展示：最佳 Prompt + 分数曲线（坐标轴，首轮为基准） + 每轮可展开详情。
 */
export type OptimizationResultsProps = {
  snapshot: OptimizationSnapshot
}

export function OptimizationResults({ snapshot }: OptimizationResultsProps) {
  const { t } = useLocale()
  const [expandedRound, setExpandedRound] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)

  function handleCopy() {
    navigator.clipboard.writeText(snapshot.bestPrompt).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  function toggleRound(round: number) {
    setExpandedRound(expandedRound === round ? null : round)
  }

  return (
    <div className="clay-card space-y-4 p-4" data-testid="optimization-results">
      {/* 最佳 Prompt */}
      <section>
        <div className="flex items-center gap-2">
          <Trophy size={20} weight="fill" className="text-yellow-500" />
          <h3 className="text-base font-semibold text-ink">{t('optimize.bestPromptTitle')}</h3>
          <span className="ml-auto rounded-full border border-mint/30 bg-mint-bg px-2 py-0.5 text-xs font-semibold text-mint">
            {snapshot.bestScore} {t('results.score')}
          </span>
        </div>
        <div className="mt-2 relative">
          <pre className="clay-input max-h-48 overflow-y-auto overscroll-contain rounded-lg p-3 text-sm leading-relaxed whitespace-pre-wrap">
            {snapshot.bestPrompt}
          </pre>
          <button
            onClick={handleCopy}
            className="absolute right-2 top-2 rounded-md border border-outline bg-paper-soft px-2 py-1 text-xs text-text-secondary hover:bg-paper-soft/80"
            data-testid="copy-best-prompt"
          >
            <span className="flex items-center gap-1">
              <Copy size={12} />
              {copied ? t('optimize.copied') : t('optimize.copy')}
            </span>
          </button>
        </div>
      </section>

      {/* 分数曲线 */}
      <section>
        <h3 className="text-sm font-semibold text-ink">{t('optimize.scoreCurve')}</h3>
        <div className="mt-2" data-testid="score-curve">
          <ScoreCurveChart scores={snapshot.rounds.map((r) => r.averageScore)} />
        </div>
      </section>

      {/* 轮次列表 */}
      <section>
        <h3 className="text-sm font-semibold text-ink">{t('optimize.roundDetails')}</h3>
        <div className="mt-2 space-y-1">
          {snapshot.rounds.map((round) => (
            <RoundItem
              key={round.round}
              round={round}
              isBest={round.averageScore === snapshot.bestScore}
              expanded={expandedRound === round.round}
              onToggle={() => toggleRound(round.round)}
            />
          ))}
        </div>
      </section>

      {/* 统计摘要 */}
      <div className="flex flex-wrap gap-3 border-t border-outline pt-3 text-xs text-text-muted">
        <span>{t('optimize.totalTokens')}: {snapshot.accumulatedTokens.toLocaleString()}</span>
        <span>{t('optimize.totalRoundsRan')}: {snapshot.rounds.length}</span>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 轮次子组件
// ---------------------------------------------------------------------------

function RoundItem({
  round,
  isBest,
  expanded,
  onToggle,
}: {
  round: OptimizationRound
  isBest: boolean
  expanded: boolean
  onToggle: () => void
}) {
  const { t } = useLocale()

  return (
    <div className={`rounded-lg border ${isBest ? 'border-mint/40 bg-mint-bg/30' : 'border-outline'}`}>
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm"
      >
        {expanded ? <CaretDown size={12} /> : <CaretRight size={12} />}
        <span className="font-medium text-ink">
          {t('optimize.round')} {round.round}
        </span>
        <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-semibold ${
          isBest ? 'bg-mint/20 text-mint' : 'bg-paper-soft text-text-secondary'
        }`}>
          {round.averageScore} {t('results.score')}
        </span>
        {isBest && <Trophy size={12} weight="fill" className="text-yellow-500" />}
      </button>

      {expanded && (
        <div className="border-t border-outline px-3 py-2 text-xs">
          <pre className="max-h-32 overflow-y-auto overscroll-contain whitespace-pre-wrap text-text-secondary leading-relaxed">
            {round.promptContent}
          </pre>
          <div className="mt-2 flex flex-wrap gap-2 text-text-muted">
            <span>Token: {round.tokenCount.toLocaleString()}</span>
            <span>Latency: {(round.latencyMs / 1000).toFixed(1)}s</span>
          </div>
          <ReasoningPanel reasoning={round.optimizerReasoning} label={t('optimize.optimizerReasoning')} />
        </div>
      )}
    </div>
  )
}
