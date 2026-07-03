import { NextResponse } from 'next/server'
import { toApiErrorResponse } from '@/lib/api/errors'
import { evaluateAnswerRequestSchema } from '@/lib/api/schemas'
import { evaluateAnswer } from '@/lib/evaluation/answer-evaluator'
import type { EvaluateAnswerRequest } from '@/lib/evaluation/answer-evaluation-contract'
import { clampInt } from '@/lib/utils'

function sanitizeProvider(provider: EvaluateAnswerRequest['targetProvider']) {
  return {
    ...provider,
    maxConcurrency: clampInt(Number(provider.maxConcurrency || 1), 1, 20),
    retryCount: clampInt(Number(provider.retryCount || 0), 0, 5),
    timeoutMs: clampInt(Number(provider.timeoutMs || 60000), 1000, 120000),
  }
}

export async function POST(request: Request) {
  try {
    const body = evaluateAnswerRequestSchema.parse(await request.json())
    const result = await evaluateAnswer({
      ...body,
      targetProvider: sanitizeProvider(body.targetProvider),
      judgeProvider: sanitizeProvider(body.judgeProvider),
      evaluationPrompt: body.evaluationPrompt.trim(),
    })
    return NextResponse.json(result)
  } catch (error) {
    const response = toApiErrorResponse(error)
    return NextResponse.json(response.body, { status: response.status })
  }
}
