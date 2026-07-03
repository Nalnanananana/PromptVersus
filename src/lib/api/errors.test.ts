import { describe, expect, it } from 'vitest'
import { ZodError } from 'zod'
import { RateLimitError, TimeoutProviderError } from '@/lib/providers/provider-types'
import { sanitizeErrorMessage, toApiErrorResponse } from './errors'

describe('sanitizeErrorMessage', () => {
  it('masks sk style secrets', () => {
    expect(sanitizeErrorMessage('failed with sk-1234567890abcdef')).not.toContain('sk-1234567890abcdef')
  })

  it('masks bearer tokens', () => {
    expect(sanitizeErrorMessage('Authorization: Bearer abc.def_123')).toBe('Authorization: Bearer ***')
  })

  it('keeps actionable Chinese error text', () => {
    expect(sanitizeErrorMessage('OpenAI 缺少 API Key')).toBe('OpenAI 缺少 API Key')
  })
})

describe('toApiErrorResponse', () => {
  it('maps validation errors to a 400 response', () => {
    const response = toApiErrorResponse(new ZodError([]))

    expect(response.status).toBe(400)
    expect(response.body.code).toBe('VALIDATION_ERROR')
  })

  it('maps rate limit errors to a 429 response', () => {
    const response = toApiErrorResponse(new RateLimitError('limited', 1000))

    expect(response.status).toBe(429)
    expect(response.body.code).toBe('RATE_LIMITED')
  })

  it('maps timeout errors to a 504 response', () => {
    const response = toApiErrorResponse(new TimeoutProviderError('timeout'))

    expect(response.status).toBe(504)
    expect(response.body.code).toBe('PROVIDER_TIMEOUT')
  })

  it('masks secrets in generic errors', () => {
    const response = toApiErrorResponse(new Error('bad key sk-1234567890abcdef'))

    expect(response.status).toBe(502)
    expect(response.body.error).not.toContain('sk-1234567890abcdef')
  })
})
