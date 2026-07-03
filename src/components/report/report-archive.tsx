'use client'

import { useEffect, useState } from 'react'
import { ClipboardText, FileText, Lightning } from '@phosphor-icons/react'
import type { AnswerHistoryEntry } from '../workbench/workbench-types'
import { ANSWER_HISTORY_STORAGE_KEY, isAnswerHistoryEntry } from '../workbench/workbench-types'
import { useLocale } from '@/lib/i18n/locale-context'
import { readJsonArrayFromStorage } from '@/lib/storage/safe-local-storage'
import {
  readOptimizationSessions,
} from '@/lib/optimization/optimization-session-storage'
import type { OptimizationSessionEntry } from '@/lib/optimization/optimizer-types'
import { ReportEvalList } from './report-eval-list'
import { ReportOptimizationList } from './report-optimization-list'

type ReportTab = 'eval' | 'optimize'

/**
 * ReportArchive —— 报告页容器。
 *
 * 双区标签：评测记录（单次评测归档）/ 优化会话（自动优化归档）。
 * 数据在容器统一读取，分发给两个列表子组件，保持子组件无副作用、易测。
 */
export function ReportArchive() {
  const { t } = useLocale()
  const [tab, setTab] = useState<ReportTab>('eval')
  const [history, setHistory] = useState<AnswerHistoryEntry[]>([])
  const [sessions, setSessions] = useState<OptimizationSessionEntry[]>([])

  useEffect(() => {
    setHistory(readJsonArrayFromStorage(ANSWER_HISTORY_STORAGE_KEY, isAnswerHistoryEntry))
    setSessions(readOptimizationSessions())
  }, [])

  // 两边都空：单一空状态，不显示标签栏。
  if (history.length === 0 && sessions.length === 0) {
    return (
      <div className="clay-card flex flex-col items-center justify-center p-10 text-center" data-testid="report-archive">
        <ClipboardText size={44} weight="duotone" className="text-text-muted" />
        <p className="mt-4 text-base font-semibold text-text-secondary">{t('report.empty')}</p>
        <p className="mt-1.5 text-sm font-normal text-text-muted">{t('report.emptyHint')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-3" data-testid="report-archive">
      {/* 标签栏 */}
      <div className="flex gap-1 rounded-lg border border-outline bg-paper-soft p-1 text-sm font-medium" data-testid="report-tabs">
        <TabButton active={tab === 'eval'} onClick={() => setTab('eval')} icon={<FileText size={15} weight="duotone" />}>
          {t('report.tabEval')} ({history.length})
        </TabButton>
        <TabButton active={tab === 'optimize'} onClick={() => setTab('optimize')} icon={<Lightning size={15} weight="duotone" />}>
          {t('report.tabOptimize')} ({sessions.length})
        </TabButton>
      </div>

      {tab === 'eval' ? <ReportEvalList history={history} /> : <ReportOptimizationList sessions={sessions} />}
    </div>
  )
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 transition-colors ${
        active ? 'bg-ink text-paper' : 'text-text-secondary hover:bg-paper'
      }`}
    >
      {icon}
      {children}
    </button>
  )
}
