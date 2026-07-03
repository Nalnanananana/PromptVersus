'use client'

import { useMemo, useState } from 'react'
import {
  FileText,
  CaretDown,
  CaretUp,
  Target,
  ChatCenteredText,
  Clock,
  Funnel,
  ArrowsDownUp,
  TrendUp,
  TrendDown,
} from '@phosphor-icons/react'
import type { AnswerHistoryEntry } from '../workbench/workbench-types'
import { JudgeResultView } from '../workbench/judge-result-view'
import { ReasoningPanel } from '../workbench/reasoning-panel'
import { Markdown } from '@/components/ui/markdown'
import { useLocale } from '@/lib/i18n/locale-context'
import { levelBadgeClass, scoreColorClass } from '../workbench/level-utils'

type SortMode = 'time-desc' | 'score-desc'

function uniqueSorted(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean))).sort((a, b) => a.localeCompare(b))
}

function timestampOf(item: AnswerHistoryEntry): number {
  return new Date(item.createdAt).getTime()
}

function scoreStripeClass(score: number): string {
  if (score >= 80) return 'bg-mint'
  if (score >= 50) return 'bg-orange'
  return 'bg-rose'
}

function reportIndex(index: number): string {
  return `#${String(index + 1).padStart(3, '0')}`
}

function previousSamePrompt(item: AnswerHistoryEntry, history: AnswerHistoryEntry[]): AnswerHistoryEntry | null {
  const currentTime = timestampOf(item)
  return history
    .filter((candidate) =>
      candidate.id !== item.id &&
      candidate.promptTitle === item.promptTitle &&
      timestampOf(candidate) < currentTime,
    )
    .sort((a, b) => timestampOf(b) - timestampOf(a))[0] ?? null
}

/**
 * ReportEvalList —— 单次评测记录列表（报告页「评测记录」标签）。
 *
 * 从旧 ReportArchive 抽出：保留 toolbar/筛选/排序/编号卡片与展开详情，
 * 展开态改用 Markdown 渲染答案、补充成本与思考过程。
 */
export function ReportEvalList({ history }: { history: AnswerHistoryEntry[] }) {
  const { t } = useLocale()
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [promptFilter, setPromptFilter] = useState('all')
  const [levelFilter, setLevelFilter] = useState('all')
  const [sortMode, setSortMode] = useState<SortMode>('time-desc')

  const promptOptions = useMemo(
    () => uniqueSorted(history.map((item) => item.promptTitle || t('report.unnamed'))),
    [history, t],
  )

  const levelOptions = useMemo(() => uniqueSorted(history.map((item) => item.level)), [history])

  const visibleHistory = useMemo(() => {
    const filtered = history.filter((item) => {
      const promptTitle = item.promptTitle || t('report.unnamed')
      return (
        (promptFilter === 'all' || promptTitle === promptFilter) &&
        (levelFilter === 'all' || item.level === levelFilter)
      )
    })
    return filtered.slice().sort((a, b) => {
      if (sortMode === 'score-desc') return b.totalScore - a.totalScore || timestampOf(b) - timestampOf(a)
      return timestampOf(b) - timestampOf(a)
    })
  }, [history, levelFilter, promptFilter, sortMode, t])

  function toggle(id: string) {
    setExpandedId((prev) => (prev === id ? null : id))
  }

  return (
    <div className="space-y-3">
      <section className="clay-card p-3" data-testid="report-toolbar">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-[180px] flex-1 text-xs font-medium text-text-secondary">
            <span className="mb-1 flex items-center gap-1.5">
              <Funnel size={14} weight="duotone" />
              {t('report.filterPrompt')}
            </span>
            <select
              data-testid="report-prompt-filter"
              value={promptFilter}
              onChange={(event) => setPromptFilter(event.target.value)}
              className="clay-input w-full px-3 py-2 text-sm font-medium"
            >
              <option value="all">{t('report.allPrompts')}</option>
              {promptOptions.map((prompt) => (
                <option key={prompt} value={prompt}>{prompt}</option>
              ))}
            </select>
          </label>

          <label className="min-w-[150px] text-xs font-medium text-text-secondary">
            <span className="mb-1 block">{t('report.filterLevel')}</span>
            <select
              data-testid="report-level-filter"
              value={levelFilter}
              onChange={(event) => setLevelFilter(event.target.value)}
              className="clay-input w-full px-3 py-2 text-sm font-medium"
            >
              <option value="all">{t('report.allLevels')}</option>
              {levelOptions.map((level) => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
          </label>

          <label className="min-w-[170px] text-xs font-medium text-text-secondary">
            <span className="mb-1 flex items-center gap-1.5">
              <ArrowsDownUp size={14} weight="duotone" />
              {t('report.sortBy')}
            </span>
            <select
              data-testid="report-sort-mode"
              value={sortMode}
              onChange={(event) => setSortMode(event.target.value as SortMode)}
              className="clay-input w-full px-3 py-2 text-sm font-medium"
            >
              <option value="time-desc">{t('report.sortTimeDesc')}</option>
              <option value="score-desc">{t('report.sortScoreDesc')}</option>
            </select>
          </label>
        </div>
      </section>

      {visibleHistory.length === 0 ? (
        <div className="clay-card p-8 text-center text-sm font-medium text-text-muted">
          {t('report.filteredEmpty')}
        </div>
      ) : visibleHistory.map((item, index) => {
        const isOpen = expandedId === item.id
        const previous = previousSamePrompt(item, history)
        const delta = previous ? item.totalScore - previous.totalScore : null
        return (
          <article key={item.id} data-testid="report-card" className="clay-card overflow-visible">
            <button
              type="button"
              onClick={() => toggle(item.id)}
              aria-expanded={isOpen}
              className="flex w-full flex-wrap items-center gap-3 p-4 text-left"
            >
              <span className={`h-14 w-1.5 shrink-0 rounded-full ${scoreStripeClass(item.totalScore)}`} />

              <span className="flex h-9 min-w-12 shrink-0 items-center justify-center rounded-md border border-outline bg-paper-soft px-2 font-mono text-xs font-medium text-text-muted">
                {reportIndex(index)}
              </span>

              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-outline bg-paper-soft text-text-secondary">
                <FileText size={18} weight="duotone" />
              </span>

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-base font-semibold text-ink">
                  {item.promptTitle || t('report.unnamed')}
                </h3>
                <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-normal text-text-muted">
                  <Clock size={12} weight="duotone" />
                  {new Date(item.createdAt).toLocaleString()}
                  <span className="text-outline">·</span>
                  {item.questionTitle || t('report.noQuestion')}
                  <span className="text-outline">·</span>
                  {item.targetModel}
                  <span className="text-outline">·</span>
                  {item.judgeModel}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="text-right">
                  <p className={`text-xl font-semibold leading-none ${scoreColorClass(item.totalScore)}`}>
                    {item.totalScore}
                  </p>
                  <p className="text-[10px] font-medium text-text-muted">{t('results.score')}</p>
                </div>
                <span className={`rounded-full border border-outline px-2.5 py-0.5 text-xs font-medium ${levelBadgeClass(item.level)}`}>
                  {item.level}
                </span>
              </div>

              <span className="flex h-7 w-7 items-center justify-center rounded-md border border-outline bg-paper-soft text-text-muted">
                {isOpen ? <CaretUp size={16} weight="bold" /> : <CaretDown size={16} weight="bold" />}
              </span>
            </button>

            {isOpen && (
              <div className="border-t border-outline p-4">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full border border-outline bg-paper-soft px-2.5 py-0.5 text-[11px] font-normal text-text-secondary">
                    {t('report.targetLabel')}: {item.targetModel}
                  </span>
                  <span className="rounded-full border border-outline bg-paper-soft px-2.5 py-0.5 text-[11px] font-normal text-text-secondary">
                    {t('report.judgeLabel')}: {item.judgeModel}
                  </span>
                  {delta !== null && (
                    <span className="flex items-center gap-1 rounded-full border border-outline bg-white px-2.5 py-0.5 text-[11px] font-medium text-text-secondary">
                      {delta >= 0 ? <TrendUp size={13} weight="duotone" className="text-mint" /> : <TrendDown size={13} weight="duotone" className="text-rose" />}
                      {t('report.deltaFromPrevious')}: {delta >= 0 ? '+' : ''}{delta}
                    </span>
                  )}
                </div>

                <div className="mt-3.5">
                  <h4 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <Target size={16} weight="duotone" className="text-text-muted" />
                    {t('report.targetAnswer')}
                  </h4>
                  <div className="clay-input mt-1.5 rounded-md">
                    <div className="max-h-72 overflow-y-auto overscroll-contain p-3 pr-2">
                      <Markdown>{item.targetAnswer}</Markdown>
                    </div>
                  </div>
                  <ReasoningPanel reasoning={item.targetReasoning} />
                </div>

                <div className="mt-3.5">
                  <h4 className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <ChatCenteredText size={16} weight="duotone" className="text-text-muted" />
                    {t('report.judgeReport')}
                  </h4>
                  <JudgeResultView judgeResult={item.judgeResult} />
                </div>
              </div>
            )}
          </article>
        )
      })}
    </div>
  )
}
