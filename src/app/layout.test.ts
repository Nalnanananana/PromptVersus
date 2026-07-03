import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const layoutSource = readFileSync(join(process.cwd(), 'src/app/layout.tsx'), 'utf8')

describe('RootLayout script bootstrap', () => {
  it('uses next/script for inline bootstrap scripts instead of raw script tags', () => {
    expect(layoutSource).toContain("from 'next/script'")
    expect(layoutSource).toContain('strategy="beforeInteractive"')
    expect(layoutSource).not.toContain('<script dangerouslySetInnerHTML')
  })
})
