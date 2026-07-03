/**
 * SSRF 防护 —— 校验用户提供的 Provider Base URL 指向公网地址。
 *
 * 背景：目标/评测模型的 Base URL 完全由用户填写，服务端会直接 fetch。
 * 若不加限制，攻击者可传入 http://169.254.169.254（云 metadata）、
 * http://127.0.0.1、内网地址等，诱导服务端代发请求（SSRF）。
 *
 * 策略：默认只允许 http/https 且主机名不落在环回/私有/链路本地/保留网段。
 * 通过环境变量 ALLOW_PRIVATE_PROVIDER_URL=true 可放行私有地址，
 * 便于本地开发对接自建网关（默认关闭，生产不应开启）。
 *
 * 注意：这是基于主机名/字面 IP 的静态校验，不能防御 DNS rebinding。
 * 对于将本项目作为多租户公开服务部署的场景，还应在网络层加出站限制。
 */

const PRIVATE_HOSTNAMES = new Set(['localhost', '0.0.0.0', '::', '[::]'])

function isPrivateEnvEnabled(): boolean {
  return process.env.ALLOW_PRIVATE_PROVIDER_URL === 'true'
}

/** 解析点分十进制 IPv4；非 IPv4 返回 null。 */
function parseIpv4(host: string): [number, number, number, number] | null {
  const parts = host.split('.')
  if (parts.length !== 4) return null
  const octets = parts.map((part) => {
    if (!/^\d+$/.test(part)) return NaN
    return Number(part)
  })
  if (octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return null
  return octets as [number, number, number, number]
}

/** 判断 IPv4 是否落在环回/私有/链路本地/保留网段。 */
function isPrivateIpv4([a, b]: [number, number, number, number]): boolean {
  if (a === 10) return true // 10.0.0.0/8
  if (a === 127) return true // 127.0.0.0/8 loopback
  if (a === 0) return true // 0.0.0.0/8 unspecified
  if (a === 169 && b === 254) return true // 169.254.0.0/16 link-local (incl. metadata)
  if (a === 172 && b >= 16 && b <= 31) return true // 172.16.0.0/12
  if (a === 192 && b === 168) return true // 192.168.0.0/16
  return false
}

/** 判断 IPv6 是否为环回/未指定/链路本地/唯一本地地址。 */
function isPrivateIpv6(host: string): boolean {
  const normalized = host.replace(/^\[/, '').replace(/\]$/, '').toLowerCase()
  if (normalized === '::1' || normalized === '::') return true
  if (normalized.startsWith('fe80:')) return true // link-local
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true // unique local fc00::/7
  return false
}

function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase()
  if (PRIVATE_HOSTNAMES.has(host)) return true

  const ipv4 = parseIpv4(host)
  if (ipv4) return isPrivateIpv4(ipv4)

  if (host.includes(':') || host.startsWith('[')) return isPrivateIpv6(host)

  return false
}

/**
 * 校验 Base URL 指向公网。非法或指向私有地址时抛错。
 * @throws Error 协议非 http(s)、URL 非法、或主机落在私有网段（且未放行）。
 */
export function assertPublicUrl(url: string): void {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new Error('Base URL 格式非法')
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Base URL 必须使用 http:// 或 https:// 协议')
  }

  if (isPrivateEnvEnabled()) return

  if (isPrivateHost(parsed.hostname)) {
    throw new Error(
      'Base URL 指向本地或内网地址，已被拦截以防止 SSRF。如需对接本地网关，请设置环境变量 ALLOW_PRIVATE_PROVIDER_URL=true。',
    )
  }
}
