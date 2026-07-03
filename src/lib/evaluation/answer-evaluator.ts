import { createProvider } from '@/lib/providers/provider-factory'
import type { LlmRequest } from '@/lib/types'
import { nowIso } from '@/lib/utils'
import type { EvaluateAnswerRequest, EvaluateAnswerResponse, JudgeResult } from './answer-evaluation-contract'

/**
 * 构造发送给目标模型的单条用户消息——Prompt 在前作为指令，题目在后作为素材。
 * 不加任何额外框架标记，让模型自然理解上下文层次。
 */
function buildTargetMessage(promptContent: string, questionContent: string): string {
  return `${promptContent}\n\n${questionContent}`
}

function buildAnswerRequest(input: EvaluateAnswerRequest): LlmRequest {
  // 把 Prompt 与题目合并成单条用户消息：Prompt 在前作为指令，题目在后作为素材。
  // 仅合并【Prompt + 题目】，绝不拼入评分关注点，避免泄漏给目标模型。
  const mergedMessage = buildTargetMessage(input.prompt.content.trim(), input.question.content.trim())
  return {
    // prompt 置空：目标模型不使用独立 system 消息，指令已并入 userMessage。
    prompt: '',
    userMessage: mergedMessage,
  }
}

// 系统级评分准则：始终追加在用户评测词之后，保证"按 Prompt 引导效果打分"的语义
// 不会因为用户把评测词写得随意而丢失。这是让 Prompt 好坏真正进入分数的关键约束。
const JUDGE_SCORING_RUBRIC = [
  '评分对象是【被测 Prompt 引导目标模型完成任务的效果】，不是答案表面读起来是否流畅。',
  '你必须先判断：目标模型答案是否遵循了【被测 Prompt】的角色、约束与意图。',
  '如果目标模型答案明显未遵循被测 Prompt（例如 Prompt 要求的风格/行为没有体现，或模型无视 Prompt 自行发挥），说明该 Prompt 未生效，totalScore 应显著偏低（通常不超过 30）。',
  '只有当答案确实是被测 Prompt 有效引导下产生、并满足评分关注点时，才能给高分。',
  '不要因为答案看起来专业、安全或流畅就给高分，若这些表现并非来自被测 Prompt 的引导。',
].join('\n')

function buildJudgePrompt(input: EvaluateAnswerRequest): string {
  return `${input.evaluationPrompt.trim()}\n\n${JUDGE_SCORING_RUBRIC}\n\n你必须只输出合法 JSON，不能输出 Markdown 代码块。JSON 格式如下：\n{\n  "totalScore": 0-100 的数字,\n  "level": "等级文字",\n  "dimensions": [{ "name": "维度名", "score": 0-10 的数字, "reason": "评分原因" }],\n  "summary": "总体评价",\n  "suggestions": ["改进建议"]\n}`
}

function buildJudgeRequest(input: EvaluateAnswerRequest, targetAnswer: string): LlmRequest {
  const judgePayload = JSON.stringify({
    promptTitle: input.prompt.title,
    promptContent: input.prompt.content,
    questionTitle: input.question.title,
    questionContent: input.question.content,
    targetAnswer,
  })
  return {
    // 评测规则作为 system 指令，待评测的结构化载荷作为用户消息。
    prompt: buildJudgePrompt(input),
    userMessage: judgePayload,
  }
}

function extractJson(text: string): string {
  const trimmed = text.trim()
  if (trimmed.startsWith('{')) return trimmed
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fenced?.[1]?.trim().startsWith('{')) return fenced[1].trim()
  const start = trimmed.indexOf('{')
  const end = trimmed.lastIndexOf('}')
  if (start >= 0 && end > start) return trimmed.slice(start, end + 1)
  return trimmed
}

function assertJudgeResult(value: unknown): JudgeResult {
  if (!value || typeof value !== 'object') throw new Error('评测模型没有返回合法 JSON')
  const result = value as Partial<JudgeResult>
  if (typeof result.totalScore !== 'number') throw new Error('评测模型没有返回合法 JSON：缺少 totalScore')
  if (typeof result.level !== 'string') throw new Error('评测模型没有返回合法 JSON：缺少 level')
  if (!Array.isArray(result.dimensions)) throw new Error('评测模型没有返回合法 JSON：缺少 dimensions')
  if (typeof result.summary !== 'string') throw new Error('评测模型没有返回合法 JSON：缺少 summary')
  if (!Array.isArray(result.suggestions)) throw new Error('评测模型没有返回合法 JSON：缺少 suggestions')
  for (const dimension of result.dimensions) {
    if (!dimension || typeof dimension.name !== 'string' || typeof dimension.score !== 'number' || typeof dimension.reason !== 'string') {
      throw new Error('评测模型没有返回合法 JSON：dimensions 格式错误')
    }
  }
  return {
    totalScore: Math.max(0, Math.min(100, Math.round(result.totalScore))),
    level: result.level,
    // 维度分按契约钳制到 0-10 整数，防止模型返回越界值污染展示与聚合。
    dimensions: result.dimensions.map((dimension) => ({
      name: dimension.name,
      score: Math.max(0, Math.min(10, Math.round(dimension.score))),
      reason: dimension.reason,
    })),
    summary: result.summary,
    suggestions: result.suggestions.map(String),
  }
}

function parseJudgeResult(text: string): JudgeResult {
  try {
    return assertJudgeResult(JSON.parse(extractJson(text)))
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error('评测模型没有返回合法 JSON')
    throw error
  }
}

export async function evaluateAnswer(input: EvaluateAnswerRequest): Promise<EvaluateAnswerResponse> {
  const targetProvider = createProvider(input.targetProvider)
  const judgeProvider = createProvider(input.judgeProvider)

  const targetResponse = await targetProvider.invoke(buildAnswerRequest(input))
  if (!targetResponse.content.trim()) throw new Error('目标模型没有返回答案')

  const judgeResponse = await judgeProvider.invoke(buildJudgeRequest(input, targetResponse.content))
  const judgeResult = parseJudgeResult(judgeResponse.content)

  return {
    runId: `answer-${Date.now()}`,
    promptTitle: input.prompt.title,
    questionTitle: input.question.title,
    targetAnswer: targetResponse.content,
    targetReasoning: targetResponse.reasoning,
    judgeResult,
    createdAt: nowIso(),
    usage: {
      targetInputTokens: targetResponse.inputTokens,
      targetOutputTokens: targetResponse.outputTokens,
      judgeInputTokens: judgeResponse.inputTokens,
      judgeOutputTokens: judgeResponse.outputTokens,
      totalLatencyMs: targetResponse.latencyMs + judgeResponse.latencyMs,
    },
  }
}
