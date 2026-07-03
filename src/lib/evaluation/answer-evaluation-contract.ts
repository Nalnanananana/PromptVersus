import type { ApiProviderConfig } from '@/lib/types'

/**
 * 宽松的 fetch 函数签名，便于测试注入 mock。
 * 真实 `typeof fetch` 有多个重载，mock 很难精确匹配所有签名，
 * 但实际调用只用到 (url, init?) → Promise<Response>。
 */
export type FetchFn = (url: string, init?: RequestInit) => Promise<Response>

export type StandardQuestion = {
  id: string
  title: string
  content: string
}

export type PromptInput = {
  id?: string
  title: string
  content: string
}

export type JudgeDimension = {
  name: string
  score: number
  reason: string
}

export type JudgeResult = {
  totalScore: number
  level: string
  dimensions: JudgeDimension[]
  summary: string
  suggestions: string[]
}

export type EvaluateAnswerRequest = {
  prompt: PromptInput
  question: StandardQuestion
  targetProvider: ApiProviderConfig
  judgeProvider: ApiProviderConfig
  evaluationPrompt: string
}

export type EvaluateAnswerUsage = {
  targetInputTokens: number
  targetOutputTokens: number
  judgeInputTokens: number
  judgeOutputTokens: number
  totalLatencyMs: number
}

export type EvaluateAnswerResponse = {
  runId: string
  promptTitle: string
  questionTitle: string
  targetAnswer: string
  /** 目标模型的思考过程（如有）。 */
  targetReasoning?: string
  judgeResult: JudgeResult
  createdAt: string
  usage: EvaluateAnswerUsage
}
