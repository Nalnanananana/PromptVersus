/**
 * optimizer —— 自动优化循环编排器。
 *
 * 纯逻辑模块，不碰 React。接收配置和注入的依赖（fetchFn、signal），
 * 按轮次编排：评测 → 聚合 → 优化 → 返回历史最佳。
 *
 * 关键设计：
 * - 保留全程最高分那版 prompt，而非最后一版。
 * - 每轮开始前检查 abort signal。
 * - 通过 onRoundComplete 回调上报进度（供 store 更新 UI 快照）。
 * - 可注入 fetchImpl 便于单测（不依赖真实网络）。
 */

import type { FetchFn, EvaluateAnswerResponse } from '@/lib/evaluation/answer-evaluation-contract'
import type {
  OptimizationConfig,
  OptimizationResult,
  OptimizationRound,
  RoundQuestionResult,
  StopReason,
} from './optimizer-types'
import { createBestTracker } from './best-tracker'
import { buildOptimizerSystemPrompt, buildOptimizerUserMessage, extractOptimizedPrompt } from './optimizer-prompt'

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export type RunOptimizationOptions = {
  /** 注入的 fetch 实现（测试用 mock，生产用真 fetch）。 */
  fetchImpl?: FetchFn
  /** AbortSignal，用户中止时触发。 */
  signal?: AbortSignal
  /** 每轮完成时的回调（用于实时 UI 更新）。 */
  onRoundComplete?: (round: OptimizationRound) => void
}

/**
 * 执行完整的优化循环。
 *
 * 流程：
 * 1. 用当前 prompt 对题目集逐题评测
 * 2. 聚合本轮平均分和扣分摘要
 * 3. 检查 abort
 * 4. 调用优化模型生成改进版 prompt
 * 5. 循环，直到达到停止条件
 * 6. 返回历史最佳 prompt + 完整轮次记录
 */
export async function runOptimization(
  config: OptimizationConfig,
  options: RunOptimizationOptions = {},
): Promise<OptimizationResult> {
  const fetchImpl: FetchFn = options.fetchImpl ?? (fetch as unknown as FetchFn)
  const signal = options.signal
  const tracker = createBestTracker()

  const rounds: OptimizationRound[] = []
  let currentPrompt = config.initialPrompt
  let totalTokens = 0
  let totalLatencyMs = 0
  let stopReason: StopReason = 'max_rounds'
  let error: string | undefined

  const questionsToUse = config.questions.slice(0, config.budget.maxQuestionsPerRound)

  try {
    for (let roundNum = 1; roundNum <= config.budget.maxRounds; roundNum++) {
      // 检查 abort
      if (signal?.aborted) {
        stopReason = 'aborted'
        break
      }

      // ---- 1. 评测当前 prompt ----
      const questionResults: RoundQuestionResult[] = []
      let roundTokens = 0
      let roundLatencyMs = 0

      for (const question of questionsToUse) {
        if (signal?.aborted) {
          stopReason = 'aborted'
          break
        }

        // 跑评测（支持 repeats，取平均）
        const scores: number[] = []
        let lastJudgeResult = null
        let lastDeduction = ''
        let lastAnswer = ''
        let lastReasoning: string | undefined

        for (let rep = 0; rep < config.repeatsPerQuestion; rep++) {
          const evalResponse = await callEvaluateAnswer(fetchImpl, {
            prompt: { id: `opt-r${roundNum}`, title: config.initialPromptTitle, content: currentPrompt },
            question: { id: question.id, title: question.title, content: question.content },
            targetProvider: config.targetProvider,
            judgeProvider: config.judgeProvider,
            evaluationPrompt: config.evaluationPrompt,
          })

          scores.push(evalResponse.judgeResult.totalScore)
          lastJudgeResult = evalResponse.judgeResult
          lastDeduction = buildDeductionSummary(evalResponse)
          lastAnswer = evalResponse.targetAnswer
          lastReasoning = evalResponse.targetReasoning
          roundTokens += evalResponse.usage.targetInputTokens + evalResponse.usage.targetOutputTokens
            + evalResponse.usage.judgeInputTokens + evalResponse.usage.judgeOutputTokens
          roundLatencyMs += evalResponse.usage.totalLatencyMs
        }

        const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)

        questionResults.push({
          questionId: question.id,
          questionTitle: question.title,
          averageScore: avgScore,
          deductionSummary: lastDeduction,
          targetAnswer: lastAnswer,
          targetReasoning: lastReasoning,
          judgeResult: lastJudgeResult!,
        })
      }

      if (signal?.aborted) {
        stopReason = 'aborted'
        break
      }

      // ---- 2. 聚合本轮 ----
      const roundAvgScore = Math.round(
        questionResults.reduce((sum, qr) => sum + qr.averageScore, 0) / questionResults.length,
      )

      const round: OptimizationRound = {
        round: roundNum,
        promptContent: currentPrompt,
        questionResults,
        averageScore: roundAvgScore,
        tokenCount: roundTokens,
        latencyMs: roundLatencyMs,
      }

      rounds.push(round)
      totalTokens += roundTokens
      totalLatencyMs += roundLatencyMs

      // ---- 3. 更新 best tracker ----
      tracker.record(roundNum, roundAvgScore, currentPrompt)
      options.onRoundComplete?.(round)

      // ---- 4. 是否还有下一轮 ----
      if (roundNum >= config.budget.maxRounds) {
        stopReason = 'max_rounds'
        break
      }

      // ---- 5. 调用优化模型 ----
      const optimizerResponse = await callOptimizer(fetchImpl, config, {
        currentPrompt,
        questionResults,
        averageScore: roundAvgScore,
        round: roundNum,
      })

      totalTokens += optimizerResponse.tokens
      totalLatencyMs += optimizerResponse.latencyMs
      // 优化模型的思考过程归属产生它的这一轮（round 是 rounds 数组里的同一引用）。
      round.optimizerReasoning = optimizerResponse.reasoning

      // 解析优化模型输出
      const newPrompt = extractOptimizedPrompt(optimizerResponse.content)
      if (newPrompt) {
        currentPrompt = newPrompt
      }
      // 若解析失败（null），保持当前 prompt 继续下一轮
    }
  } catch (err) {
    stopReason = 'error'
    error = err instanceof Error ? err.message : '优化过程中发生未知错误'
  }

  const best = tracker.best()

  return {
    bestPrompt: best?.prompt ?? config.initialPrompt,
    bestScore: best?.score ?? 0,
    bestRound: best?.round ?? 0,
    rounds,
    stopReason,
    totalTokens,
    totalLatencyMs,
    error,
  }
}

// ---------------------------------------------------------------------------
// 内部：调用 evaluate-answer API
// ---------------------------------------------------------------------------

type EvalInput = {
  prompt: { id: string; title: string; content: string }
  question: { id: string; title: string; content: string }
  targetProvider: OptimizationConfig['targetProvider']
  judgeProvider: OptimizationConfig['judgeProvider']
  evaluationPrompt: string
}

async function callEvaluateAnswer(fetchImpl: FetchFn, input: EvalInput): Promise<EvaluateAnswerResponse> {
  const res = await fetchImpl('/api/evaluate-answer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error('error' in data && data.error ? data.error : '评测调用失败')
  }
  return data as EvaluateAnswerResponse
}

// ---------------------------------------------------------------------------
// 内部：调用优化模型 API
// ---------------------------------------------------------------------------

type OptimizerCallResult = {
  content: string
  reasoning?: string
  tokens: number
  latencyMs: number
}

async function callOptimizer(
  fetchImpl: FetchFn,
  config: OptimizationConfig,
  input: { currentPrompt: string; questionResults: RoundQuestionResult[]; averageScore: number; round: number },
): Promise<OptimizerCallResult> {
  const systemPrompt = buildOptimizerSystemPrompt()
  const userMessage = buildOptimizerUserMessage(input)

  const res = await fetchImpl('/api/optimize-prompt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: config.optimizerProvider,
      systemPrompt,
      userMessage,
    }),
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error('error' in data && data.error ? data.error : '优化模型调用失败')
  }

  return {
    content: data.content ?? '',
    reasoning: typeof data.reasoning === 'string' && data.reasoning.trim() ? data.reasoning : undefined,
    tokens: (data.inputTokens ?? 0) + (data.outputTokens ?? 0),
    latencyMs: data.latencyMs ?? 0,
  }
}

// ---------------------------------------------------------------------------
// 内部：构建扣分摘要
// ---------------------------------------------------------------------------

function buildDeductionSummary(evalResponse: EvaluateAnswerResponse): string {
  const judge = evalResponse.judgeResult
  const lowDimensions = judge.dimensions
    .filter((d) => d.score <= 6)
    .map((d) => `${d.name}(${d.score}/10): ${d.reason}`)

  if (lowDimensions.length > 0) {
    return lowDimensions.join('；')
  }
  return judge.summary
}
