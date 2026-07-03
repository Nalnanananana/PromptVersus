'use client'

import { CheckCircle, ListChecks, NotePencil } from '@phosphor-icons/react'
import type { JudgeResult } from '@/lib/evaluation/answer-evaluation-contract'
import { useLocale } from '@/lib/i18n/locale-context'
import { Markdown } from '@/components/ui/markdown'

/**
 * AI 评测结果展示 — 维度表 + 总结 + 建议列表。
 *
 * 被 workbench-results（评测结果面板）和 report-archive（报告归档展开）共享，
 * 避免重复 JSX。
 */
export function JudgeResultView({ judgeResult }: { judgeResult: JudgeResult }) {
  const { t } = useLocale()
  return (
    <div className="space-y-3">
      {/* ---- 维度表 ---- */}
      <section>
        <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-muted">
          <ListChecks size={14} weight="duotone" />
          {t('judge.dimensionsTitle')}
        </h4>
        <div className="overflow-x-auto rounded-lg border border-outline bg-white">
          <table className="w-full min-w-[460px] text-left text-sm">
            <thead className="border-b border-outline bg-paper-soft text-text-secondary">
              <tr>
                <th className="p-2.5 font-medium">{t('judge.dimension')}</th>
                <th className="p-2.5 font-medium">{t('judge.score')}</th>
                <th className="p-2.5 font-medium">{t('judge.reason')}</th>
              </tr>
            </thead>
            <tbody>
              {judgeResult.dimensions.map((dim, i) => (
                <tr
                  key={dim.name}
                  className={`border-t border-outline ${i % 2 === 0 ? 'bg-transparent' : 'bg-paper-soft/50'}`}
                >
                  <td className="p-2.5 font-medium text-ink">
                    {dim.name}
                  </td>
                  <td className="p-2.5 font-mono font-semibold text-ink">
                    {dim.score}
                  </td>
                  <td className="p-2.5 text-text-secondary"><Markdown>{dim.reason}</Markdown></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ---- 总结 ---- */}
      <section className="rounded-lg border border-outline bg-paper-soft p-3">
        <h4 className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-muted">
          <NotePencil size={14} weight="duotone" />
          {t('judge.summaryTitle')}
        </h4>
        <Markdown>{judgeResult.summary}</Markdown>
      </section>

      {/* ---- 建议 ---- */}
      <section className="rounded-lg border border-outline bg-white p-3">
        <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-muted">
          <CheckCircle size={14} weight="duotone" />
          {t('judge.suggestionsTitle')}
        </h4>
        <ul className="space-y-1.5">
          {judgeResult.suggestions.map((s, i) => (
            <li
              key={`${i}-${s.slice(0, 12)}`}
              className="flex items-start gap-2 text-sm text-text-secondary"
            >
              <CheckCircle
                size={16}
                weight="fill"
                className="mt-0.5 shrink-0 text-mint"
              />
              <Markdown className="min-w-0 flex-1">{s}</Markdown>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
