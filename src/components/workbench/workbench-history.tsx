'use client'

import { ClockCounterClockwise, ClipboardText } from '@phosphor-icons/react'
import { useLocale } from '@/lib/i18n/locale-context'
import type { AnswerHistoryEntry } from './workbench-types'
import { levelBadgeClass } from './level-utils'

type WorkbenchHistoryProps = {
  history: AnswerHistoryEntry[]
}

export function WorkbenchHistory({ history }: WorkbenchHistoryProps) {
  const { t } = useLocale()
  return (
    <section className="clay-card p-4" data-testid="workbench-history">
      <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
        <span className="flex h-8 w-8 items-center justify-center rounded-md border border-outline bg-paper-soft text-text-secondary">
          <ClockCounterClockwise size={18} weight="duotone" />
        </span>
        {t('history.title')}
        {history.length > 0 && (
          <span className="ml-auto rounded-full border border-outline bg-paper-soft px-2.5 py-0.5 text-xs font-medium text-text-muted">
            {history.length} {t('history.count')}
          </span>
        )}
      </h2>

      {history.length === 0 ? (
        <div className="flex flex-col items-center gap-2.5 py-6 text-center">
          <ClipboardText
            size={40}
            weight="duotone"
            className="text-text-muted"
          />
          <p className="text-sm font-medium text-text-secondary">
            {t('history.empty')}
          </p>
          <p className="text-xs font-normal text-text-muted">
            {t('history.emptyHint')}
          </p>
        </div>
      ) : (
        <div className="mt-3 max-h-[360px] overflow-auto rounded-lg border border-outline bg-white">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="border-b border-outline bg-paper-soft text-text-secondary">
              <tr>
                <th className="p-2.5 font-medium">{t('history.colTime')}</th>
                <th className="p-2.5 font-medium">{t('history.colPrompt')}</th>
                <th className="p-2.5 font-medium">{t('history.colQuestion')}</th>
                <th className="hidden p-2.5 font-medium md:table-cell">{t('history.colTargetModel')}</th>
                <th className="hidden p-2.5 font-medium md:table-cell">{t('history.colJudgeModel')}</th>
                <th className="p-2.5 font-medium">{t('history.colTotal')}</th>
                <th className="p-2.5 font-medium">{t('history.colLevel')}</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item, i) => (
                <tr
                  key={item.id}
                  className={`border-t border-outline transition-colors duration-150 hover:bg-paper-soft ${
                    i % 2 === 0 ? 'bg-transparent' : 'bg-paper-soft/50'
                  }`}
                >
                  <td className="p-2.5 whitespace-nowrap font-normal text-text-muted">
                    {new Date(item.createdAt).toLocaleString()}
                  </td>
                  <td className="p-2.5 font-medium text-ink">
                    {item.promptTitle}
                  </td>
                  <td className="p-2.5 font-normal text-text-secondary">
                    {item.questionTitle}
                  </td>
                  <td className="hidden p-2.5 font-normal text-text-muted md:table-cell">{item.targetModel}</td>
                  <td className="hidden p-2.5 font-normal text-text-muted md:table-cell">{item.judgeModel}</td>
                  <td className="p-2.5 font-mono font-semibold text-ink">
                    {item.totalScore}
                  </td>
                  <td className="p-2.5">
                    <span
                      className={`inline-block rounded-full border border-outline px-2.5 py-0.5 text-xs font-medium ${levelBadgeClass(item.level)}`}
                    >
                      {item.level}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}