/**
 * 自动优化闭环的核心类型定义。
 *
 * 职责：定义优化循环中流转的数据结构。
 * 不包含任何逻辑，纯类型声明。
 */

import type { ApiProviderConfig } from '@/lib/types'
import type { JudgeResult } from '@/lib/evaluation/answer-evaluation-contract'

// ---------------------------------------------------------------------------
// 配置
// ---------------------------------------------------------------------------

/** 优化循环的完整配置输入。 */
export type OptimizationConfig = {
  /** 初始 Prompt 正文。 */
  initialPrompt: string
  /** 初始 Prompt 标题（展示用）。 */
  initialPromptTitle: string
  /** 评测题目集。 */
  questions: OptimizationQuestion[]
  /** 目标模型（被评测）。 */
  targetProvider: ApiProviderConfig
  /** 评测模型（打分）。 */
  judgeProvider: ApiProviderConfig
  /** 优化模型（生成改进版 Prompt）。 */
  optimizerProvider: ApiProviderConfig
  /** 评测 Prompt（喂给 judge 的指令）。 */
  evaluationPrompt: string
  /** 预算与限制。 */
  budget: OptimizationBudget
  /** 每道题重复评测次数（稳定性模式），默认 1。 */
  repeatsPerQuestion: number
}

/** 优化题目（从标准题目简化而来）。 */
export type OptimizationQuestion = {
  id: string
  title: string
  content: string
}

/** 预算限制。 */
export type OptimizationBudget = {
  /** 最大优化轮次。 */
  maxRounds: number
  /** 每轮评测的最大题目数（从题目集中截取）。 */
  maxQuestionsPerRound: number
}

// ---------------------------------------------------------------------------
// 轮次结果
// ---------------------------------------------------------------------------

/** 单轮优化的每道题评测摘要。 */
export type RoundQuestionResult = {
  questionId: string
  questionTitle: string
  /** 若启用稳定性(repeats>1)则为平均分，否则为单次分。 */
  averageScore: number
  /** 扣分理由摘要（来自 judge 的 summary + dimensions）。 */
  deductionSummary: string
  /** 目标模型最后一次的答案（报告页展开可看）。 */
  targetAnswer: string
  /** 目标模型思考过程（如有）。 */
  targetReasoning?: string
  /** 完整 JudgeResult（UI 展开时可看）。 */
  judgeResult: JudgeResult
}

/** 单轮优化结果。 */
export type OptimizationRound = {
  /** 轮次编号，从 1 开始。 */
  round: number
  /** 本轮使用的 Prompt 正文。 */
  promptContent: string
  /** 本轮各题评测结果。 */
  questionResults: RoundQuestionResult[]
  /** 本轮平均分（所有题目的 averageScore 的均值）。 */
  averageScore: number
  /** 本轮累计 token 消耗。 */
  tokenCount: number
  /** 本轮耗时（ms）。 */
  latencyMs: number
  /** 优化模型生成本轮改进版 Prompt 时的思考过程（如有）。 */
  optimizerReasoning?: string
}

// ---------------------------------------------------------------------------
// 最终输出
// ---------------------------------------------------------------------------

/** 优化循环停止原因。 */
export type StopReason =
  | 'max_rounds'     // 达到最大轮次
  | 'aborted'        // 用户中止
  | 'error'          // 运行出错

/** 优化循环的完整结果。 */
export type OptimizationResult = {
  /** 最佳 Prompt 正文。 */
  bestPrompt: string
  /** 最佳平均分。 */
  bestScore: number
  /** 最佳出现在第几轮。 */
  bestRound: number
  /** 全部轮次记录。 */
  rounds: OptimizationRound[]
  /** 停止原因。 */
  stopReason: StopReason
  /** 累计总 token。 */
  totalTokens: number
  /** 累计总耗时（ms）。 */
  totalLatencyMs: number
  /** 错误信息（stopReason=error 时有值）。 */
  error?: string
}

// ---------------------------------------------------------------------------
// 进度快照（给 UI 实时展示）
// ---------------------------------------------------------------------------

export type OptimizationStatus = 'idle' | 'running' | 'done' | 'error' | 'aborted'

/** UI 可订阅的优化进度快照。 */
export type OptimizationSnapshot = {
  status: OptimizationStatus
  /** 当前轮次（1-based）。 */
  currentRound: number
  /** 配置的最大轮次。 */
  totalRounds: number
  /** 历史最佳分。 */
  bestScore: number
  /** 历史最佳 Prompt。 */
  bestPrompt: string
  /** 累计 token。 */
  accumulatedTokens: number
  /** 已完成的所有轮次。 */
  rounds: OptimizationRound[]
  /** 错误信息。 */
  error: string
}

// ---------------------------------------------------------------------------
// 持久化会话（报告页归档）
// ---------------------------------------------------------------------------

/**
 * 一次已完成优化的归档记录，持久化到 localStorage 供报告页查看。
 * 只保留展示所需字段，不含 provider 的 apiKey 等敏感信息。
 */
export type OptimizationSessionEntry = {
  id: string
  createdAt: string
  /** 初始 Prompt 标题（展示用）。 */
  promptTitle: string
  targetModel: string
  judgeModel: string
  /** 初始 Prompt 正文。 */
  initialPrompt: string
  /** 初始平均分（首轮）。 */
  initialScore: number
  /** 最佳 Prompt 正文。 */
  bestPrompt: string
  /** 最佳平均分。 */
  bestScore: number
  /** 停止原因。 */
  stopReason: StopReason
  /** 累计 token。 */
  totalTokens: number
  /** 全部轮次（含每题答案/judge/推理）。 */
  rounds: OptimizationRound[]
}
