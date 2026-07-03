import { afterEach, describe, expect, it, vi } from 'vitest'
import { assertPublicUrl } from './ssrf-guard'

describe('assertPublicUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('allows normal public https endpoints', () => {
    expect(() => assertPublicUrl('https://api.openai.com/v1')).not.toThrow()
    expect(() => assertPublicUrl('https://generativelanguage.googleapis.com/v1beta')).not.toThrow()
  })

  it('rejects non-http(s) protocols', () => {
    expect(() => assertPublicUrl('ftp://example.com')).toThrow()
    expect(() => assertPublicUrl('file:///etc/passwd')).toThrow()
    expect(() => assertPublicUrl('gopher://example.com')).toThrow()
  })

  it('rejects localhost and loopback', () => {
    expect(() => assertPublicUrl('http://localhost:3000/v1')).toThrow()
    expect(() => assertPublicUrl('http://127.0.0.1/v1')).toThrow()
    expect(() => assertPublicUrl('http://127.1.2.3/v1')).toThrow()
    expect(() => assertPublicUrl('http://[::1]/v1')).toThrow()
  })

  it('rejects cloud metadata endpoint', () => {
    expect(() => assertPublicUrl('http://169.254.169.254/latest/meta-data/')).toThrow()
  })

  it('rejects private IPv4 ranges', () => {
    expect(() => assertPublicUrl('http://10.0.0.5/v1')).toThrow()
    expect(() => assertPublicUrl('http://172.16.0.1/v1')).toThrow()
    expect(() => assertPublicUrl('http://172.31.255.255/v1')).toThrow()
    expect(() => assertPublicUrl('http://192.168.1.1/v1')).toThrow()
  })

  it('rejects link-local and unspecified addresses', () => {
    expect(() => assertPublicUrl('http://0.0.0.0/v1')).toThrow()
    expect(() => assertPublicUrl('http://169.254.10.20/v1')).toThrow()
  })

  it('allows public IPv4 that is not in private ranges', () => {
    expect(() => assertPublicUrl('https://8.8.8.8/v1')).not.toThrow()
    // 172.32 is outside the private 172.16/12 block
    expect(() => assertPublicUrl('https://172.32.0.1/v1')).not.toThrow()
  })

  it('rejects malformed urls', () => {
    expect(() => assertPublicUrl('not a url')).toThrow()
    expect(() => assertPublicUrl('')).toThrow()
  })

  it('allows private urls when ALLOW_PRIVATE_PROVIDER_URL is enabled', () => {
    vi.stubEnv('ALLOW_PRIVATE_PROVIDER_URL', 'true')
    expect(() => assertPublicUrl('http://localhost:8080/v1')).not.toThrow()
    expect(() => assertPublicUrl('http://192.168.1.10/v1')).not.toThrow()
  })
})
