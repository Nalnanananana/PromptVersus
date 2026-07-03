'use client'

import { useState } from 'react'
import { Brain, CaretDown, CaretUp } from '@phosphor-icons/react'
import { useLocale } from '@/lib/i18n/locale-context'
import { Markdown } from '@/components/ui/markdown'

/**
 * ReasoningPanel —— 可折叠的模型思考过程展示。
 *
 * 供工作台评测结果与报告页共享：模型的推理链通常很长，默认折叠，
 * 展开后用 Markdown 渲染（避免裸露 `###` 等标记）。reasoning 为空时不渲染。
 */
export type ReasoningPanelProps = {
  reasoning?: string
  /** 折叠标题，默认取 i18n 的 results.reasoning。 */
  label?: string
}

export function ReasoningPanel({ reasoning, label }: ReasoningPanelProps) {
  const { t } = useLocale()
  const [open, setOpen] = useState(false)

  if (!reasoning?.trim()) return null

  return (
    <div className="mt-2 rounded-lg border border-outline bg-paper-soft" data-testid="reasoning-panel">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center gap-1.5 px-3 py-2 text-left text-xs font-semibold text-text-secondary"
      >
        <Brain size={14} weight="duotone" className="text-text-muted" />
        {label ?? t('results.reasoning')}
        <span className="ml-auto">
          {open ? <CaretUp size={14} weight="bold" /> : <CaretDown size={14} weight="bold" />}
        </span>
      </button>
      {open && (
        <div className="max-h-72 overflow-y-auto overscroll-contain border-t border-outline px-3 py-2">
          <Markdown className="text-xs">{reasoning}</Markdown>
        </div>
      )}
    </div>
  )
}
