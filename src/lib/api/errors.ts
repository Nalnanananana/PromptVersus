import { ZodError } from 'zod'
import { RateLimitError, TimeoutProviderError } from '@/lib/providers/provider-types'

export type ApiErrorBody = {
  error: string
  code: string
}

export type ApiErrorResponse = {
  status: number
  body: ApiErrorBody
}

export function sanitizeErrorMessage(message: string): string {
  return message
    .replace(/sk-[A-Za-z0-9_-]{8,}/g, 'sk-***')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer ***')
}

export function toApiErrorResponse(error: unknown): ApiErrorResponse {
  if (error instanceof ZodError) {
    return {
      status: 400,
      body: {
        code: 'VALIDATION_ERROR',
        error: '请求参数格式不正确，请检查必填字段和 Provider 配置。',
      },
    }
  }

  if (error instanceof RateLimitError) {
    return {
      status: 429,
      body: {
        code: 'RATE_LIMITED',
        error: '模型服务返回限流，请降低并发或稍后重试。',
      },
    }
  }

  if (error instanceof TimeoutProviderError) {
    return {
      status: 504,
      body: {
        code: 'PROVIDER_TIMEOUT',
        error: '模型服务调用超时，请检查 Base URL、模型 ID 或调大超时时间。',
      },
    }
  }

  const message = error instanceof Error ? sanitizeErrorMessage(error.message) : '评测失败'
  return {
    status: 502,
    body: {
      code: 'EVALUATION_FAILED',
      error: message,
    },
  }
}
