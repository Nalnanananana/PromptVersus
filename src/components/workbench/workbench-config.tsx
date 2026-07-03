'use client'

import { Flask, ClipboardText, Gear, Brain } from '@phosphor-icons/react'
import type { UseWorkbenchReturn } from '../use-workbench'
import { useLocale } from '@/lib/i18n/locale-context'
import {
  providerStandards,
  type ProviderForm,
  type RealProviderKind,
} from './workbench-types'

/* ---- 内联 Provider 配置子组件 ---- */
function ProviderFields({
  title,
  form,
  onChange,
  accent,
}: {
  title: string
  form: ProviderForm
  onChange: (f: ProviderForm) => void
  accent: string
}) {
  const { t } = useLocale()
  const standard =
    providerStandards.find((s) => s.kind === form.kind) ?? providerStandards[0]
  return (
    <div className="rounded-lg border border-outline bg-paper-soft p-3">
      <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-ink">
        <span className={`h-2 w-2 rounded-full ${accent}`} />
        {title}
      </p>
      <div className="grid gap-2.5 md:grid-cols-2">
        <label className="text-xs font-medium text-text-secondary">
          {t('config.providerStandard')}
          <select
            value={form.kind}
            onChange={(e) =>
              onChange({ ...form, kind: e.target.value as RealProviderKind })
            }
            className="clay-input mt-1 w-full px-2.5 py-1.5 text-sm font-medium"
          >
            {providerStandards.map((p) => (
              <option key={p.kind} value={p.kind}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-text-secondary">
          {t('config.modelId')}
          <input
            value={form.model}
            onChange={(e) => onChange({ ...form, model: e.target.value })}
            placeholder={standard.modelHint}
            className="clay-input mt-1 w-full px-2.5 py-1.5 text-sm font-medium"
          />
        </label>
        <label className="text-xs font-medium text-text-secondary md:col-span-2">
          Base URL
          <input
            value={form.baseUrl}
            onChange={(e) => onChange({ ...form, baseUrl: e.target.value })}
            placeholder={standard.defaultBaseUrl}
            className="clay-input mt-1 w-full px-2.5 py-1.5 text-sm font-medium"
          />
        </label>
        <label className="text-xs font-medium text-text-secondary md:col-span-2">
          API Key
          <input
            type="password"
            value={form.apiKey}
            onChange={(e) => onChange({ ...form, apiKey: e.target.value })}
            placeholder={t('config.apiKeyHint')}
            className="clay-input mt-1 w-full px-2.5 py-1.5 text-sm font-medium"
          />
        </label>
      </div>
    </div>
  )
}

/* ---- 主组件 ---- */
export function WorkbenchConfig({ wb }: { wb: UseWorkbenchReturn }) {
  const { t } = useLocale()

  return (
    <div className="space-y-4" data-testid="workbench-config">
      {/* ---- Prompt + Question 并排贴纸卡 ---- */}
      <div className="grid gap-4 xl:grid-cols-2">
        {/* Prompt 编辑 */}
        <section className="clay-card p-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-outline bg-paper-soft text-text-secondary">
              <Flask size={18} weight="duotone" />
            </span>
            {t('config.promptEdit')}
          </h2>
          <div className="mt-3 grid gap-2.5">
            <label className="text-xs font-medium text-text-secondary">
              {t('config.title')}
              <input
                value={wb.promptName}
                onChange={(e) => wb.updatePromptName(e.target.value)}
                className="clay-input mt-1 w-full px-3 py-2 text-base font-medium"
              />
            </label>
            <label className="text-xs font-medium text-text-secondary">
              {t('config.content')}
              <textarea
                value={wb.promptContent}
                onChange={(e) => wb.updatePromptContent(e.target.value)}
                rows={7}
                className="clay-input mt-1 w-full px-3 py-2 font-mono text-sm leading-5 resize-y"
              />
            </label>
          </div>
        </section>

        {/* 标准题目 */}
        <section className="clay-card p-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-outline bg-paper-soft text-text-secondary">
              <ClipboardText size={18} weight="duotone" />
            </span>
            {t('config.standardQuestion')}
          </h2>
          <div className="mt-3 grid gap-2.5">
            <label className="text-xs font-medium text-text-secondary">
              {t('config.questionTitle')}
              <input
                value={wb.questionTitle}
                onChange={(e) => wb.updateQuestionTitle(e.target.value)}
                className="clay-input mt-1 w-full px-3 py-2 text-base font-medium"
              />
            </label>
            <label className="text-xs font-medium text-text-secondary">
              {t('config.questionContent')}
              <textarea
                value={wb.questionContent}
                onChange={(e) => wb.updateQuestionContent(e.target.value)}
                rows={7}
                className="clay-input mt-1 w-full px-3 py-2 font-mono text-sm leading-5 resize-y"
              />
            </label>
          </div>
        </section>
      </div>

      {/* ---- 模型与评测器 ---- */}
      <section className="clay-card p-4">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <span className="flex h-8 w-8 items-center justify-center rounded-md border border-outline bg-paper-soft text-text-secondary">
            <Gear size={18} weight="duotone" />
          </span>
          {t('config.modelAndJudge')}
        </h2>
        <p className="mt-1.5 text-xs font-normal text-text-secondary">
          {t('config.modelDesc')}
        </p>
        <div className="mt-3 grid gap-3 xl:grid-cols-2">
          <ProviderFields
            title={t('config.targetModel')}
            form={wb.targetProvider}
            onChange={wb.updateTargetProvider}
            accent="bg-orange"
          />
          <ProviderFields
            title={t('config.judgeModel')}
            form={wb.judgeProvider}
            onChange={wb.updateJudgeProvider}
            accent="bg-lavender"
          />
        </div>
        <p className="mt-2.5 text-[11px] font-normal text-text-muted">
          {t('config.apiKeyNote')}
        </p>
      </section>

      {/* ---- 评测 Prompt ---- */}
      <section className="clay-card p-4">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <span className="flex h-8 w-8 items-center justify-center rounded-md border border-outline bg-paper-soft text-text-secondary">
            <Brain size={18} weight="duotone" />
          </span>
          {t('config.evalPrompt')}
        </h2>
        <textarea
          value={wb.evaluationPrompt}
          onChange={(e) => wb.updateEvaluationPrompt(e.target.value)}
          rows={4}
          className="clay-input mt-3 w-full px-3 py-2 font-mono text-sm leading-5 resize-y"
        />
      </section>

      {/* ---- 缺失字段提示 ---- */}
      {wb.missingFields.length > 0 && (
        <div className="rounded-lg border border-rose/30 bg-rose-bg p-3.5 text-sm font-normal text-ink">
          <p className="font-semibold text-rose">{t('config.missingFields')}</p>
          <ul className="mt-1.5 list-disc pl-5 space-y-0.5 text-text-secondary">
            {wb.missingFields.map((f) => (
              <li key={f}>{f}</li>
            ))}
            {wb.invalidUrlFields.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      )}

    </div>
  )
}