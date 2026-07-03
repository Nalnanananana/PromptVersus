import { describe, expect, it } from 'vitest'
import { POST } from './route'

describe('POST /api/evaluate-answer', () => {
  it('returns a structured validation error for malformed requests', async () => {
    const response = await POST(new Request('http://localhost/api/evaluate-answer', {
      method: 'POST',
      body: JSON.stringify({ prompt: { title: '', content: '' } }),
    }))
    const body = await response.json()

    expect(response.status).toBe(400)
    expect(body).toEqual({
      code: 'VALIDATION_ERROR',
      error: '请求参数格式不正确，请检查必填字段和 Provider 配置。',
    })
  })
})
