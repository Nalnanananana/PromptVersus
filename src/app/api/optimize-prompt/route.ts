import { NextResponse } from 'next/server'
import { z } from 'zod'
import { toApiErrorResponse } from '@/lib/api/errors'
import { providerConfigSchema } from '@/lib/api/schemas'
import { createProvider } from '@/lib/providers/provider-factory'
import { clampInt } from '@/lib/utils'
import type { ApiProviderConfig, LlmRequest } from '@/lib/types'

/**
 * POST /api/optimize-prompt
 *
 * 调用优化模型生成改进版 Prompt。
 * 输入：provider 配置 + system prompt + user message
 * 输出：{ content, reasoning, inputTokens, outputTokens, latencyMs }
 */

const requestSchema = z.object({
  provider: providerConfigSchema,
  systemPrompt: z.string().min(1),
  userMessage: z.string().min(1),
})

function sanitizeProvider(provider: z.infer<typeof providerConfigSchema>): ApiProviderConfig {
  return {
    ...provider,
    maxConcurrency: clampInt(Number(provider.maxConcurrency || 1), 1, 20),
    retryCount: clampInt(Number(provider.retryCount || 0), 0, 5),
    timeoutMs: clampInt(Number(provider.timeoutMs || 60000), 1000, 120000),
  }
}

export async function POST(request: Request) {
  try {
    const body = requestSchema.parse(await request.json())
    const config = sanitizeProvider(body.provider)
    const provider = createProvider(config)

    const llmRequest: LlmRequest = {
      prompt: body.systemPrompt,
      userMessage: body.userMessage,
    }

    const response = await provider.invoke(llmRequest)

    return NextResponse.json({
      content: response.content,
      reasoning: response.reasoning,
      inputTokens: response.inputTokens,
      outputTokens: response.outputTokens,
      latencyMs: response.latencyMs,
    })
  } catch (error) {
    const response = toApiErrorResponse(error)
    return NextResponse.json(response.body, { status: response.status })
  }
}
