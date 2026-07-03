export function estimateTokens(text: string): number {
  const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) ?? []).length
  const latinWords = (text.match(/[A-Za-z0-9_]+/g) ?? []).length
  const punctuation = (text.match(/[^\s\u4e00-\u9fa5A-Za-z0-9_]/g) ?? []).length
  return Math.max(1, Math.ceil(chineseChars / 1.6 + latinWords * 1.3 + punctuation * 0.3))
}
