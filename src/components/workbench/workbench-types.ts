import type { ApiProviderConfig, ProviderKind } from '@/lib/types'
import type { JudgeResult } from '@/lib/evaluation/answer-evaluation-contract'

// ---------------------------------------------------------------------------
// Storage keys — 共享给 report-archive 等消费者，避免硬编码
// ---------------------------------------------------------------------------

export const ANSWER_HISTORY_STORAGE_KEY = 'promptops.answerHistory'
export const WORKBENCH_PROMPT_STORAGE_KEY = 'promptops.workbenchPrompt'
export const WORKBENCH_QUESTION_STORAGE_KEY = 'promptops.workbenchQuestion'
export const WORKBENCH_EVALUATION_PROMPT_STORAGE_KEY = 'promptops.workbenchEvaluationPrompt'
export const WORKBENCH_TARGET_PROVIDER_STORAGE_KEY = 'promptops.workbenchTargetProvider'
export const WORKBENCH_JUDGE_PROVIDER_STORAGE_KEY = 'promptops.workbenchJudgeProvider'

export const MAX_HISTORY_ENTRIES = 8

export const DEFAULT_EVALUATION_PROMPT =
  '你是严格的 Prompt 评测专家。你的任务是评估【被测 Prompt】引导目标模型完成任务的效果，而不是评估答案表面是否流畅。请先判断目标模型答案是否遵循了被测 Prompt 的角色、约束与意图：若答案明显未遵循被测 Prompt（例如模型无视 Prompt 自行发挥），说明该 Prompt 未生效，应给显著偏低的分数。只有当答案确实由被测 Prompt 有效引导产生并满足评分关注点时才给高分。评分要具体、有证据。'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type RealProviderKind = Exclude<ProviderKind, 'mock'>

export type WorkbenchPrompt = {
  id: string
  name: string
  content: string
}

export type WorkbenchQuestion = {
  id: string
  title: string
  content: string
}

export type ProviderStandard = {
  kind: RealProviderKind
  label: string
  defaultBaseUrl: string
  modelHint: string
}

export type ProviderForm = {
  kind: RealProviderKind
  model: string
  baseUrl: string
  apiKey: string
}

export type AnswerHistoryEntry = {
  id: string
  createdAt: string
  promptTitle: string
  questionTitle: string
  targetModel: string
  judgeModel: string
  totalScore: number
  level: string
  /** 完整评测结果（用于报告页仓库展开） */
  targetAnswer: string
  /** 目标模型思考过程（如有）。 */
  targetReasoning?: string
  judgeResult: JudgeResult
}

// ---------------------------------------------------------------------------
// Provider standards
// ---------------------------------------------------------------------------

export const providerStandards: ProviderStandard[] = [
  {
    kind: 'openai',
    label: 'OpenAI',
    defaultBaseUrl: 'https://api.openai.com/v1',
    modelHint: 'gpt-5.5',
  },
  {
    kind: 'anthropic',
    label: 'Claude',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    modelHint: 'claude-opus-4-8',
  },
  {
    kind: 'gemini',
    label: 'Gemini',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    modelHint: 'gemini-3.5-flash',
  },
  {
    kind: 'deepseek',
    label: 'DeepSeek',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    modelHint: 'deepseek-v4-flash',
  },
  {
    kind: 'openai-compatible',
    label: 'OpenAI-compatible',
    defaultBaseUrl: 'https://gateway.example.com/v1',
    modelHint: 'your-model-id',
  },
]

// ---------------------------------------------------------------------------
// Type guards — 共享给 report-archive 等消费者
// ---------------------------------------------------------------------------

export function isWorkbenchPrompt(value: unknown): value is WorkbenchPrompt {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    typeof item.name === 'string' &&
    typeof item.content === 'string'
  )
}

export function isWorkbenchQuestion(value: unknown): value is WorkbenchQuestion {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    typeof item.content === 'string'
  )
}

export function isAnswerHistoryEntry(value: unknown): value is AnswerHistoryEntry {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    typeof item.createdAt === 'string' &&
    typeof item.promptTitle === 'string' &&
    typeof item.questionTitle === 'string' &&
    typeof item.targetModel === 'string' &&
    typeof item.judgeModel === 'string' &&
    typeof item.totalScore === 'number' &&
    typeof item.level === 'string' &&
    typeof item.targetAnswer === 'string' &&
    item.judgeResult !== null &&
    typeof item.judgeResult === 'object'
  )
}

/**
 * 校验 ProviderForm。只校验核心字段。
 * 读取后应统一经 normalizeProviderForm 补齐字段，保证受控输入安全。
 */
export function isProviderForm(value: unknown): value is ProviderForm {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return (
    typeof item.kind === 'string' &&
    typeof item.model === 'string' &&
    typeof item.baseUrl === 'string' &&
    typeof item.apiKey === 'string'
  )
}

/** 规范化 ProviderForm，保证字段完整。 */
export function normalizeProviderForm(form: ProviderForm): ProviderForm {
  return {
    kind: form.kind,
    model: form.model,
    baseUrl: form.baseUrl,
    apiKey: form.apiKey,
  }
}

// ---------------------------------------------------------------------------
// Provider config 构造 — 单一实现，供 use-workbench 与 evaluation-workbench 共享
// ---------------------------------------------------------------------------

/** 取 provider 展示标签（如 "OpenAI"）。 */
export function providerLabel(kind: RealProviderKind): string {
  return (providerStandards.find((s) => s.kind === kind) ?? providerStandards[0]).label
}

/** 把工作台表单转换为运行期 provider 配置。 */
export function buildProviderConfig(id: string, form: ProviderForm): ApiProviderConfig {
  return {
    id,
    kind: form.kind,
    name: `${providerLabel(form.kind)} · ${form.model.trim()}`,
    baseUrl: form.baseUrl.trim(),
    apiKey: form.apiKey.trim(),
    model: form.model.trim(),
    maxConcurrency: 1,
    timeoutMs: 60000,
    retryCount: 0,
  }
}
