'use client'

import { Sword, Trophy, Minus } from '@phosphor-icons/react'
import type { VersusResult } from './use-versus'
import { useLocale } from '@/lib/i18n/locale-context'
import { scoreColorClass, levelBadgeClass } from './level-utils'
import { JudgeResultView } from './judge-result-view'

/**
 * VersusResults —— 对打评测结果展示。
 *
 * 左右并排两份评测结果，顶部高亮分差和胜负。
 * 复用 JudgeResultView 展示详细评判。
 */
type VersusResultsProps = {
  result: VersusResult
  progress?: { doneCount: number; total: number }
  promptATitle: string
  promptBTitle: string
}

export function VersusResults({ result, progress, promptATitle, promptBTitle }: VersusResultsProps) {
  const { t } = useLocale()
  const { responseA, responseB, scoreDiff } = result
  const scoreA = responseA.judgeResult.totalScore
  const scoreB = responseB.judgeResult.totalScore

  const winner: 'A' | 'B' | 'tie' =
    scoreDiff > 0 ? 'A' : scoreDiff < 0 ? 'B' : 'tie'

  return (
    <div className="space-y-4" data-testid="versus-results">
      {/* 进度（running 时显示） */}
      {progress && progress.doneCount < progress.total && (
        <div className="flex items-center gap-2 text-xs text-text-secondary">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange" />
          {t('versus.progress', { done: progress.doneCount, total: progress.total })}
        </div>
      )}

      {/* ---- 分差对比条 ---- */}
      <div className="clay-card p-4">
        <div className="flex items-center justify-between gap-4">
          {/* A 方 */}
          <div className="flex-1 text-center">
            <p className="text-xs font-medium text-text-secondary truncate">{promptATitle || 'Prompt A'}</p>
            <p className={`mt-1 text-3xl font-semibold ${scoreColorClass(scoreA)}`}>{scoreA}</p>
          </div>

          {/* 中间分差 */}
          <div className="flex flex-col items-center gap-1">
            {winner === 'tie' ? (
              <Minus size={20} weight="bold" className="text-text-muted" />
            ) : (
              <Trophy size={20} weight="fill" className={winner === 'A' ? 'text-mint' : 'text-sky'} />
            )}
            <span className="text-sm font-semibold text-ink">
              {scoreDiff > 0 ? `+${scoreDiff}` : scoreDiff === 0 ? t('versus.tie') : `${scoreDiff}`}
            </span>
            <Sword size={16} weight="duotone" className="text-text-muted" />
          </div>

          {/* B 方 */}
          <div className="flex-1 text-center">
            <p className="text-xs font-medium text-text-secondary truncate">{promptBTitle || 'Prompt B'}</p>
            <p className={`mt-1 text-3xl font-semibold ${scoreColorClass(scoreB)}`}>{scoreB}</p>
          </div>
        </div>
      </div>

      {/* ---- 并排详细结果 ---- */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* A 方详细 */}
        <div className="clay-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink truncate">
              {promptATitle || 'Prompt A'}
            </h3>
            <span className={`rounded-full border border-outline px-2 py-0.5 text-xs font-medium ${levelBadgeClass(responseA.judgeResult.level)}`}>
              {responseA.judgeResult.level}
            </span>
          </div>
          <details className="rounded-md border border-outline bg-paper-soft">
            <summary className="cursor-pointer px-3 py-2 text-xs font-medium text-text-secondary">
              {t('versus.targetAnswer')}
            </summary>
            <div className="max-h-48 overflow-y-auto whitespace-pre-wrap px-3 pb-3 text-sm leading-6 text-text-secondary">
              {responseA.targetAnswer}
            </div>
          </details>
          <JudgeResultView judgeResult={responseA.judgeResult} />
        </div>

        {/* B 方详细 */}
        <div className="clay-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink truncate">
              {promptBTitle || 'Prompt B'}
            </h3>
            <span className={`rounded-full border border-outline px-2 py-0.5 text-xs font-medium ${levelBadgeClass(responseB.judgeResult.level)}`}>
              {responseB.judgeResult.level}
            </span>
          </div>
          <details className="rounded-md border border-outline bg-paper-soft">
            <summary className="cursor-pointer px-3 py-2 text-xs font-medium text-text-secondary">
              {t('versus.targetAnswer')}
            </summary>
            <div className="max-h-48 overflow-y-auto whitespace-pre-wrap px-3 pb-3 text-sm leading-6 text-text-secondary">
              {responseB.targetAnswer}
            </div>
          </details>
          <JudgeResultView judgeResult={responseB.judgeResult} />
        </div>
      </div>
    </div>
  )
}
