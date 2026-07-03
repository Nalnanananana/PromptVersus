'use client'

import { useState } from 'react'
import {
  Rocket,
  Target,
  Brain,
  CheckSquare,
  Gauge,
  Sword,
  Flask,
  Lightning,
} from '@phosphor-icons/react'
import { useWorkbench, type UseWorkbenchProps } from '../use-workbench'
import { useLocale } from '@/lib/i18n/locale-context'
import { WorkbenchConfig } from './workbench-config'
import { WorkbenchResults } from './workbench-results'
import { WorkbenchHistory } from './workbench-history'
import { StabilityResults } from './stability-results'
import { VersusResults } from './versus-results'
import { OptimizationConfigPanel } from './optimization-config'
import { OptimizationProgress } from './optimization-progress'
import { OptimizationResults } from './optimization-results'
import { useStability } from './use-stability'
import { useVersus } from './use-versus'
import { useOptimization } from './use-optimization'
import type { EvaluateAnswerRequest } from '@/lib/evaluation/answer-evaluation-contract'
import type { OptimizationBudget } from '@/lib/optimization/optimizer-types'
import { buildProviderConfig } from './workbench-types'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type WorkbenchMode = 'single' | 'versus' | 'optimize'

// ---------------------------------------------------------------------------
// 主组件
// ---------------------------------------------------------------------------

export function EvaluationWorkbench(props: UseWorkbenchProps) {
  const wb = useWorkbench(props)
  const { t } = useLocale()
  const stability = useStability()
  const versus = useVersus()
  const optimization = useOptimization()

  const [mode, setMode] = useState<WorkbenchMode>('single')
  const [repeats, setRepeats] = useState(1)

  // Prompt B state（对打模式）
  const [promptBName, setPromptBName] = useState('')
  const [promptBContent, setPromptBContent] = useState('')

  // 优化模式配置
  const [optimizeBudget, setOptimizeBudget] = useState<OptimizationBudget>({
    maxRounds: 5,
    maxQuestionsPerRound: 3,
  })

  const primaryGridClass =
    'grid gap-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(360px,1.05fr)]'

  const missingKeyCount =
    (wb.targetProvider.apiKey.trim() === '' ? 1 : 0) +
    (wb.judgeProvider.apiKey.trim() === '' ? 1 : 0)

  const isRunning = wb.running || stability.running || versus.running || optimization.running
  const isStabilityMode = mode === 'single' && repeats > 1
  const isVersusMode = mode === 'versus'
  const isOptimizeMode = mode === 'optimize'

  // 对打模式额外校验：Prompt B 不能为空
  const versusReady = isVersusMode
    ? promptBName.trim() !== '' && promptBContent.trim() !== ''
    : true
  const cannotRun = wb.cannotRun || !versusReady

  /** 构造当前配置的 EvaluateAnswerRequest（Prompt A）。 */
  function buildRequestA(): EvaluateAnswerRequest {
    return {
      prompt: {
        id: wb.promptId,
        title: wb.promptName.trim(),
        content: wb.promptContent.trim(),
      },
      question: {
        id: wb.questionId,
        title: wb.questionTitle.trim(),
        content: wb.questionContent.trim(),
      },
      targetProvider: buildProviderConfig('target-model', wb.targetProvider),
      judgeProvider: buildProviderConfig('judge-model', wb.judgeProvider),
      evaluationPrompt: wb.evaluationPrompt.trim(),
    }
  }

  function handleRun() {
    if (cannotRun || isRunning) return

    if (isOptimizeMode) {
      optimization.clear()
      optimization.start({
        initialPrompt: wb.promptContent.trim(),
        initialPromptTitle: wb.promptName.trim(),
        questions: [{
          id: wb.questionId,
          title: wb.questionTitle.trim(),
          content: wb.questionContent.trim(),
        }],
        targetProvider: buildProviderConfig('target-model', wb.targetProvider),
        judgeProvider: buildProviderConfig('judge-model', wb.judgeProvider),
        // 优化模型默认复用 judge provider（用户未来可独立配置）
        optimizerProvider: buildProviderConfig('optimizer-model', wb.judgeProvider),
        evaluationPrompt: wb.evaluationPrompt.trim(),
        budget: optimizeBudget,
        repeatsPerQuestion: 1,
      })
    } else if (isVersusMode) {
      const requestA = buildRequestA()
      const requestB: EvaluateAnswerRequest = {
        ...requestA,
        prompt: {
          id: `versus-b-${Date.now()}`,
          title: promptBName.trim(),
          content: promptBContent.trim(),
        },
      }
      versus.clear()
      versus.run(requestA, requestB)
    } else if (isStabilityMode) {
      stability.clear()
      stability.run(buildRequestA(), repeats)
    } else {
      // 单次评测前清除批量残留，避免旧稳定性/对打结果优先展示
      stability.clear()
      versus.clear()
      wb.runEvaluation()
    }
  }

  function handleModeChange(newMode: WorkbenchMode) {
    if (newMode === mode) return
    // 切换模式时清理 batch store 旧结果，避免残留
    stability.clear()
    versus.clear()
    optimization.clear()
    setMode(newMode)
  }

  // 当前批量的错误（稳定性、对打或优化）
  const batchError = isOptimizeMode
    ? optimization.snapshot.error
    : isVersusMode ? versus.error : stability.error
  const displayError = wb.error || batchError

  // 按钮文本
  function getButtonText(): string {
    if (!isRunning) {
      return isOptimizeMode ? t('optimize.startOptimize') : t('workbench.startEval')
    }
    if (optimization.running) return t('optimize.optimizing', { done: optimization.snapshot.currentRound, total: optimization.snapshot.totalRounds })
    if (versus.running) return t('versus.progress', { done: versus.doneCount, total: versus.total })
    if (stability.running) return t('stability.progress', { done: stability.doneCount, total: stability.total })
    return t('workbench.evaluating')
  }

  return (
    <div className="space-y-5" data-testid="workbench-root">
      {/* ---- 操作栏（sticky） ---- */}
      <div className="sticky top-3 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-outline bg-paper-soft/95 p-2.5 shadow-[var(--shadow-soft)] backdrop-blur-sm">
        {/* 状态指示 */}
        <span
          className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
            isRunning
              ? 'border-orange/30 bg-orange-bg text-orange-deep'
              : cannotRun
                ? 'border-rose/30 bg-rose-bg text-rose'
                : 'border-mint/30 bg-mint-bg text-mint'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isRunning
                ? 'animate-pulse bg-orange'
                : cannotRun
                  ? 'bg-rose'
                  : 'bg-mint'
            }`}
          />
          {isRunning ? t('workbench.running') : cannotRun ? t('workbench.notReady') : t('workbench.ready')}
        </span>

        {missingKeyCount > 0 && (
          <span className="rounded-full border border-rose/30 bg-rose-bg px-3 py-1 text-xs font-medium text-rose">
            {t('workbench.keyMissing', { count: missingKeyCount })}
          </span>
        )}

        {/* 模式切换 */}
        <div className="flex rounded-md border border-outline text-xs font-medium" data-testid="mode-switch">
          <button
            onClick={() => handleModeChange('single')}
            disabled={isRunning}
            className={`px-3 py-1 rounded-l-md transition-colors ${
              mode === 'single' ? 'bg-ink text-paper' : 'text-text-secondary hover:bg-paper-soft'
            }`}
          >
            {t('mode.single')}
          </button>
          <button
            onClick={() => handleModeChange('versus')}
            disabled={isRunning}
            className={`px-3 py-1 transition-colors ${
              mode === 'versus' ? 'bg-ink text-paper' : 'text-text-secondary hover:bg-paper-soft'
            }`}
          >
            <span className="flex items-center gap-1">
              <Sword size={12} weight="bold" />
              {t('mode.versus')}
            </span>
          </button>
          <button
            onClick={() => handleModeChange('optimize')}
            disabled={isRunning}
            className={`px-3 py-1 rounded-r-md transition-colors ${
              mode === 'optimize' ? 'bg-ink text-paper' : 'text-text-secondary hover:bg-paper-soft'
            }`}
          >
            <span className="flex items-center gap-1">
              <Lightning size={12} weight="bold" />
              {t('mode.optimize')}
            </span>
          </button>
        </div>

        {/* 配置摘要（小字） */}
        <div className="hidden items-center gap-2 text-[11px] font-normal text-text-muted sm:flex">
          <span>{t('workbench.summaryPrompt')}: {wb.promptName || t('workbench.untitled')}</span>
          <span className="text-outline">·</span>
          <span>{t('workbench.summaryQuestion')}: {wb.questionTitle || t('workbench.noQuestion')}</span>
          <span className="text-outline">·</span>
          <span>{t('workbench.summaryTarget')}: {wb.targetProvider.model || '—'}</span>
          <span className="text-outline">·</span>
          <span>{t('workbench.summaryJudge')}: {wb.judgeProvider.model || '—'}</span>
        </div>

        {/* 按钮区 */}
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {/* 重复次数（单评模式下才显示） */}
          {mode === 'single' && (
            <label className="flex items-center gap-1.5 text-xs text-text-secondary">
              <Gauge size={14} weight="duotone" />
              <select
                value={repeats}
                onChange={(e) => setRepeats(Number(e.target.value))}
                disabled={isRunning}
                className="clay-input rounded-md px-2 py-1 text-xs font-medium"
                data-testid="repeats-select"
              >
                <option value={1}>{t('mode.repeatOnce')}</option>
                <option value={2}>{t('mode.repeatN', { n: 2 })}</option>
                <option value={3}>{t('mode.repeatN', { n: 3 })}</option>
                <option value={4}>{t('mode.repeatN', { n: 4 })}</option>
                <option value={5}>{t('mode.repeatN', { n: 5 })}</option>
              </select>
            </label>
          )}

          {/* 错误提示 */}
          {displayError && !isRunning && (
            <span
              data-testid="workbench-run-error"
              className="max-w-[min(560px,52vw)] rounded-md border border-rose/30 bg-rose-bg px-3 py-1 text-xs font-medium leading-5 text-rose"
            >
              {displayError}
            </span>
          )}

          {/* 中止按钮 */}
          {(stability.running || versus.running || optimization.running) && (
            <button
              onClick={optimization.running ? optimization.abort : versus.running ? versus.abort : stability.abort}
              className="sticker-button px-3 py-1.5 text-xs text-rose"
              data-testid="abort-batch-button"
            >
              {t('mode.stop')}
            </button>
          )}

          <button
            onClick={handleRun}
            disabled={cannotRun || isRunning}
            data-testid="run-evaluation-button"
            className={`sticker-button sticker-button-cta px-5 py-2.5 text-sm ${
              isRunning ? 'animate-pulse-glow' : ''
            }`}
          >
            <span className="flex items-center gap-2">
              <Rocket size={18} weight="fill" />
              {getButtonText()}
            </span>
          </button>
        </div>
      </div>

      {/* ---- 主操作区 ---- */}
      <div className={primaryGridClass} data-testid="workbench-primary-grid">
        {/* 左侧：配置 + 对打模式下的 Prompt B + 优化模式配置 */}
        <div className="space-y-4">
          <WorkbenchConfig wb={wb} />

          {/* Prompt B 编辑区（对打模式） */}
          {isVersusMode && (
            <section className="clay-card p-4" data-testid="prompt-b-section">
              <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
                <span className="flex h-8 w-8 items-center justify-center rounded-md border border-outline bg-paper-soft text-text-secondary">
                  <Flask size={18} weight="duotone" />
                </span>
                {t('versus.promptBTitle')}
              </h2>
              <div className="mt-3 grid gap-2.5">
                <label className="text-xs font-medium text-text-secondary">
                  {t('config.title')}
                  <input
                    value={promptBName}
                    onChange={(e) => setPromptBName(e.target.value)}
                    placeholder={t('versus.promptBNamePlaceholder')}
                    className="clay-input mt-1 w-full px-3 py-2 text-base font-medium"
                    data-testid="prompt-b-name"
                  />
                </label>
                <label className="text-xs font-medium text-text-secondary">
                  {t('config.content')}
                  <textarea
                    value={promptBContent}
                    onChange={(e) => setPromptBContent(e.target.value)}
                    placeholder={t('versus.promptBContentPlaceholder')}
                    rows={7}
                    className="clay-input mt-1 w-full px-3 py-2 font-mono text-sm leading-5 resize-y"
                    data-testid="prompt-b-content"
                  />
                </label>
              </div>
            </section>
          )}

          {/* 优化配置区 */}
          {isOptimizeMode && (
            <section className="clay-card p-4" data-testid="optimization-config-section">
              <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
                <span className="flex h-8 w-8 items-center justify-center rounded-md border border-outline bg-paper-soft text-text-secondary">
                  <Lightning size={18} weight="duotone" />
                </span>
                {t('optimize.configTitle')}
              </h2>
              <div className="mt-3">
                <OptimizationConfigPanel
                  budget={optimizeBudget}
                  onChange={setOptimizeBudget}
                  disabled={isRunning}
                />
              </div>
            </section>
          )}
        </div>

        {/* 右侧：结果区 */}
        {optimization.running ? (
          <OptimizationProgress snapshot={optimization.snapshot} />
        ) : optimization.hasResults ? (
          <OptimizationResults snapshot={optimization.snapshot} />
        ) : versus.hasResults && versus.result ? (
          <VersusResults
            result={versus.result}
            promptATitle={wb.promptName}
            promptBTitle={promptBName}
            progress={versus.running ? { doneCount: versus.doneCount, total: versus.total } : undefined}
          />
        ) : stability.hasResults && stability.stats ? (
          <StabilityResults
            stats={stability.stats}
            scores={stability.scores}
            progress={stability.running ? { doneCount: stability.doneCount, total: stability.total } : undefined}
          />
        ) : wb.response ? (
          <WorkbenchResults response={wb.response} />
        ) : (
          /* ---- 空状态引导面板 ---- */
          <div className="clay-card flex flex-col items-center justify-center p-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-outline bg-paper-soft text-text-secondary">
              <Target size={24} weight="duotone" />
            </span>
            <h2 className="mt-4 text-base font-semibold text-ink">{t('workbench.resultsTitle')}</h2>
            <p className="mt-1.5 text-sm font-normal text-text-secondary">
              {t('workbench.guideHint')}
            </p>

            <div className="mt-5 w-full space-y-2.5 text-left">
              <div className="flex items-start gap-2.5 rounded-lg border border-outline bg-paper-soft p-3">
                <Brain size={18} weight="duotone" className="mt-0.5 shrink-0 text-text-muted" />
                <div>
                  <p className="text-sm font-semibold text-ink">{t('workbench.targetAnswer')}</p>
                  <p className="text-xs font-normal text-text-secondary">{t('workbench.targetAnswerDesc')}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-lg border border-outline bg-paper-soft p-3">
                <CheckSquare size={18} weight="duotone" className="mt-0.5 shrink-0 text-text-muted" />
                <div>
                  <p className="text-sm font-semibold text-ink">{t('workbench.judgeReport')}</p>
                  <p className="text-xs font-normal text-text-secondary">{t('workbench.judgeReportDesc')}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ---- 历史 ---- */}
      <WorkbenchHistory history={wb.runHistory} />
    </div>
  )
}
