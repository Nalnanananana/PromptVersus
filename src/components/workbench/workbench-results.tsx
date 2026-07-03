'use client'

import {
  Sparkle,
  Target,
  ChatCenteredText,
} from '@phosphor-icons/react'
import type { EvaluateAnswerResponse } from '@/lib/evaluation/answer-evaluation-contract'
import { useLocale } from '@/lib/i18n/locale-context'
import { JudgeResultView } from './judge-result-view'
import { ReasoningPanel } from './reasoning-panel'
import { Markdown } from '@/components/ui/markdown'
import { levelBadgeClass, scoreColorClass } from './level-utils'

type WorkbenchResultsProps = {
  response: EvaluateAnswerResponse | null
}

export function WorkbenchResults({ response }: WorkbenchResultsProps) {
  const { t } = useLocale()
  if (!response) return null

  const { targetAnswer, judgeResult, runId, questionTitle } = response

  return (
    <div
      className="space-y-4"
      data-testid="workbench-results"
    >
      {/* ---- 标题栏 ---- */}
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-md border border-outline bg-paper-soft text-text-secondary">
          <Sparkle size={18} weight="duotone" />
        </span>
        <h2 className="text-base font-semibold text-ink">{t('results.title')}</h2>
        <span className="ml-auto rounded-full border border-outline bg-paper-soft px-2.5 py-0.5 font-mono text-xs font-medium text-text-muted">
          {runId.slice(0, 8)}
        </span>
      </div>

      {/* ---- 目标模型答案 ---- */}
      <section className="clay-card p-4">
        <div className="mb-2.5 flex flex-wrap items-center gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
            <Target size={16} weight="duotone" className="text-text-muted" />
            {t('results.targetAnswer')}
          </h3>
        </div>
        <div className="clay-input rounded-md">
          <div
            data-testid="target-answer-block"
            className="max-h-72 overflow-y-auto overscroll-contain p-3.5 pr-2"
          >
            <Markdown>{targetAnswer}</Markdown>
          </div>
        </div>
        <ReasoningPanel reasoning={response.targetReasoning} />
      </section>

      {/* ---- AI 评测 ---- */}
      <section className="clay-card p-4">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2.5">
          <div>
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <ChatCenteredText size={16} weight="duotone" className="text-text-muted" />
              {t('results.judgeResult')}
            </h3>
            <p className="mt-0.5 text-xs font-normal text-text-secondary">{questionTitle}</p>
          </div>
          {/* 分数卡 — 圆角方块，语义前景色 */}
          <div className="flex h-16 w-16 flex-col items-center justify-center rounded-lg border border-outline bg-paper-soft">
            <span
              className={`text-2xl font-semibold leading-none ${scoreColorClass(judgeResult.totalScore)}`}
            >
              {judgeResult.totalScore}
            </span>
            <span className="mt-0.5 text-[10px] font-medium text-text-muted">{t('results.score')}</span>
          </div>
        </div>

        {/* 等级徽章 — 居左 */}
        <span
          className={`mb-3 inline-block rounded-full border border-outline px-2.5 py-0.5 text-xs font-medium ${levelBadgeClass(judgeResult.level)}`}
        >
          {judgeResult.level}
        </span>

        <JudgeResultView judgeResult={judgeResult} />
      </section>
    </div>
  )
}