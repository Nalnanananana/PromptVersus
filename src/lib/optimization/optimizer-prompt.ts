/**
 * optimizer-prompt —— 组装给优化模型的请求正文。
 *
 * 职责：把"当前 prompt + 各题评测结果（答案、分数、扣分理由）"
 * 格式化为一段清晰的优化指令，让 optimizer 模型产出改进版 prompt。
 *
 * 输出约束：要求 optimizer 只返回新 prompt 正文，不输出解释。
 * 解析失败兜底：若返回包含围栏代码块，提取内容；否则 trim 整段作为 prompt。
 */

import type { RoundQuestionResult } from './optimizer-types'

// ---------------------------------------------------------------------------
// 组装优化请求
// ---------------------------------------------------------------------------

export type BuildOptimizerPromptInput = {
  /** 当前版本的 Prompt 正文。 */
  currentPrompt: string
  /** 本轮各题评测摘要。 */
  questionResults: RoundQuestionResult[]
  /** 本轮平均分。 */
  averageScore: number
  /** 当前轮次编号。 */
  round: number
}

/**
 * 组装优化模型的 system prompt（指令）。
 * 独立于 user message，让模型角色定位清晰。
 */
export function buildOptimizerSystemPrompt(): string {
  return [
    '你是一个 Prompt 工程师。你的任务是根据评测反馈改进一个 Prompt。',
    '',
    '规则：',
    '1. 你只能输出改进后的完整 Prompt 正文，不能输出任何解释、前言、后记。',
    '2. 保持原 Prompt 的核心意图和目标不变，只改进表达和约束。',
    '3. 针对扣分原因进行有针对性的改进。',
    '4. 不要添加与评测题目无关的约束。',
    '5. 改进后的 Prompt 不应比原文长超过 50%。',
  ].join('\n')
}

/**
 * 组装优化模型的 user message（输入数据）。
 */
export function buildOptimizerUserMessage(input: BuildOptimizerPromptInput): string {
  const lines: string[] = [
    `## 第 ${input.round} 轮优化`,
    '',
    `当前平均分：${input.averageScore}/100`,
    '',
    '## 当前 Prompt',
    '',
    '```',
    input.currentPrompt,
    '```',
    '',
    '## 各题评测结果',
    '',
  ]

  for (const qr of input.questionResults) {
    lines.push(`### ${qr.questionTitle}（得分：${qr.averageScore}）`)
    lines.push('')
    lines.push(`扣分原因：${qr.deductionSummary}`)
    lines.push('')
  }

  lines.push('## 要求')
  lines.push('')
  lines.push('请输出改进后的完整 Prompt 正文（不要输出其他内容）。')

  return lines.join('\n')
}

// ---------------------------------------------------------------------------
// 解析优化模型输出
// ---------------------------------------------------------------------------

/**
 * 从优化模型的输出中提取新 Prompt 正文。
 *
 * 兜底策略：
 * 1. 若输出包含围栏代码块（```...```），提取第一个代码块内容。
 * 2. 否则 trim 整段返回。
 * 3. 结果为空则返回 null（调用方决定如何处理）。
 */
export function extractOptimizedPrompt(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  // 尝试提取围栏代码块
  const fenceMatch = trimmed.match(/```(?:\w*)\s*\n?([\s\S]*?)```/)
  if (fenceMatch) {
    const content = fenceMatch[1]?.trim()
    return content || null
  }

  return trimmed || null
}
