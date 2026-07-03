/**
 * 浏览器端文件下载工具。
 *
 * 通过 Blob + 临时 <a> 标签触发下载，不依赖任何第三方库。
 * 仅在客户端使用（SSR 环境下 window 不存在，调用方需确保在事件回调中触发）。
 */

/**
 * 将文本内容作为文件下载到用户本地。
 *
 * @param filename 下载文件名（含扩展名，如 `prompts-export.json`）
 * @param content  文件文本内容
 * @param mimeType MIME 类型，如 `application/json`、`text/plain`
 */
export function downloadFile(filename: string, content: string, mimeType: string): void {
  if (typeof window === 'undefined') return

  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` })
  const url = URL.createObjectURL(blob)

  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)

  // 释放 Blob URL，避免内存泄漏
  URL.revokeObjectURL(url)
}
