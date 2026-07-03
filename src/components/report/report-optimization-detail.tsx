'use client'

import { useState } from 'react'
import { Trophy, Copy, CaretDown, CaretRight, FloppyDisk, Check } from '@phosphor-icons/react'
import { useLocale } from '@/lib/i18n/locale-context'
import { ScoreCurveChart } from '../workbench/score-curve-chart'
import { saveOptimizedPromptToRepository } from '@/lib/prompt-repository'
import { Markdown } from '@/components/ui/markdown'
import { JudgeResultView } from '../workbench/judge-result-view'
import { ReasoningPanel } from '../workbench/reasoning-panel'
import type { OptimizationSessionEntry, OptimizationRound } from '@/lib/optimization/optimizer-types'

/**
 * ReportOptimizationDetail —— 单个优化会话的完整详情。
 *
 * 展示：最佳 Prompt（复制 / 存为 Prompt 版本）+ 分数曲线 + 逐轮详情
 * （prompt 演化、每题 judge、目标答案与思考过程、优化模型思考过程）。
 */
export function ReportOptimizationDetail({ session }: { session: OptimizationSessionEntry }) {
  const { t } = useLocale()
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState(false)
  const [expandedRound, setExpandedRound] = useState<number | null>(null)

  function handleCopy() {
    navigator.clipboard.writeText(session.bestPrompt).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  function handleSave() {
    saveOptimizedPromptToRepository({
      title: `${session.promptTitle}（优化 ${session.bestScore}分）`,
      content: session.bestPrompt,
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-4">
      {/* 最佳 Prompt */}
      <section>
        <div className="flex flex-wrap items-center gap-2">
          <Trophy size={18} weight="fill" className="text-yellow-500" />
          <h4 className="text-sm font-semibold text-ink">{t('optimize.bestPromptTitle')}</h4>
          <span className="rounded-full border border-mint/30 bg-mint-bg px-2 py-0.5 text-xs font-semibold text-mint">
            {session.initialScore} → {session.bestScore} {t('results.score')}
          </span>
          <div className="ml-auto flex gap-2">
            <button
              onClick={handleSave}
              className="sticker-button px-2.5 py-1 text-xs"
              data-testid="save-best-prompt"
            >
              <span className="flex items-center gap-1">
                {saved ? <Check size={12} /> : <FloppyDisk size={12} />}
                {saved ? t('report.saved') : t('report.saveAsPrompt')}
              </span>
            </button>
            <button onClick={handleCopy} className="sticker-button px-2.5 py-1 text-xs" data-testid="copy-best-prompt">
              <span className="flex items-center gap-1">
                <Copy size={12} />
                {copied ? t('optimize.copied') : t('optimize.copy')}
              </span>
            </button>
          </div>
        </div>
        <pre className="clay-input mt-2 max-h-48 overflow-y-auto overscroll-contain whitespace-pre-wrap rounded-lg p-3 text-sm leading-relaxed">
          {session.bestPrompt}
        </pre>
      </section>

      {/* 分数曲线 */}
      <section>
        <h4 className="text-sm font-semibold text-ink">{t('optimize.scoreCurve')}</h4>
        <div className="mt-2">
          <ScoreCurveChart scores={session.rounds.map((r) => r.averageScore)} />
        </div>
      </section>

      {/* 逐轮详情 */}
      <section>
        <h4 className="text-sm font-semibold text-ink">{t('optimize.roundDetails')}</h4>
        <div className="mt-2 space-y-1">
          {session.rounds.map((round) => (
            <OptimizationRoundItem
              key={round.round}
              round={round}
              isBest={round.averageScore === session.bestScore}
              expanded={expandedRound === round.round}
              onToggle={() => setExpandedRound((prev) => (prev === round.round ? null : round.round))}
            />
          ))}
        </div>
      </section>

      {/* 统计 */}
      <div className="flex flex-wrap gap-3 border-t border-outline pt-3 text-xs text-text-muted">
        <span>{t('optimize.totalTokens')}: {session.totalTokens.toLocaleString()}</span>
        <span>{t('optimize.totalRoundsRan')}: {session.rounds.length}</span>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 单轮详情
// ---------------------------------------------------------------------------

function OptimizationRoundItem({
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
      <button onClick={onToggle} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm">
        {expanded ? <CaretDown size={12} /> : <CaretRight size={12} />}
        <span className="font-medium text-ink">{t('optimize.round')} {round.round}</span>
        <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-semibold ${
          isBest ? 'bg-mint/20 text-mint' : 'bg-paper-soft text-text-secondary'
        }`}>
          {round.averageScore} {t('results.score')}
        </span>
        {isBest && <Trophy size={12} weight="fill" className="text-yellow-500" />}
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-outline px-3 py-2.5 text-xs">
          {/* 本轮 Prompt */}
          <div>
            <p className="mb-1 font-semibold text-text-secondary">{t('report.roundPrompt')}</p>
            <pre className="max-h-32 overflow-y-auto overscroll-contain whitespace-pre-wrap leading-relaxed text-text-secondary">
              {round.promptContent}
            </pre>
          </div>

          {/* 每题结果 */}
          {round.questionResults.map((qr) => (
            <div key={qr.questionId} className="rounded-lg border border-outline bg-white p-2.5">
              <p className="flex items-center gap-1.5 font-semibold text-ink">
                {qr.questionTitle}
                <span className="ml-auto text-text-muted">{qr.averageScore} {t('results.score')}</span>
              </p>
              {qr.targetAnswer && (
                <div className="mt-1.5">
                  <p className="text-[11px] font-semibold text-text-muted">{t('report.targetAnswer')}</p>
                  <div className="mt-1 max-h-40 overflow-y-auto overscroll-contain rounded-md border border-outline bg-paper-soft p-2">
                    <Markdown className="text-xs">{qr.targetAnswer}</Markdown>
                  </div>
                </div>
              )}
              <ReasoningPanel reasoning={qr.targetReasoning} />
              <div className="mt-2">
                <JudgeResultView judgeResult={qr.judgeResult} />
              </div>
            </div>
          ))}

          {/* 优化模型思考过程 */}
          <ReasoningPanel reasoning={round.optimizerReasoning} label={t('optimize.optimizerReasoning')} />

          <div className="flex flex-wrap gap-2 text-text-muted">
            <span>Token: {round.tokenCount.toLocaleString()}</span>
            <span>Latency: {(round.latencyMs / 1000).toFixed(1)}s</span>
          </div>
        </div>
      )}
    </div>
  )
}
