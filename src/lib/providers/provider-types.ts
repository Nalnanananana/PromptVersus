import type { LlmRequest, LlmResponse } from '@/lib/types'

export class RateLimitError extends Error {
  constructor(message: string, readonly retryAfterMs: number) {
    super(message)
    this.name = 'RateLimitError'
  }
}

export class TimeoutProviderError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'TimeoutProviderError'
  }
}

export interface LlmProvider {
  id: string
  invoke(request: LlmRequest): Promise<LlmResponse>
}
