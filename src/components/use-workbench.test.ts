import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const hookSource = readFileSync(join(process.cwd(), 'src/components/use-workbench.ts'), 'utf8')

describe('useWorkbench hydration safety', () => {
  it('does not read browser storage from useState initializers', () => {
    expect(hookSource).not.toContain(
      'useState<ProviderForm>(() =>\n    readJsonFromStorage(WORKBENCH_TARGET_PROVIDER_STORAGE_KEY',
    )
    expect(hookSource).not.toContain(
      'useState<ProviderForm>(() =>\n    readJsonFromStorage(WORKBENCH_JUDGE_PROVIDER_STORAGE_KEY',
    )
    expect(hookSource).not.toContain(
      'useState(\n    () => readJsonFromStorage(WORKBENCH_EVALUATION_PROMPT_STORAGE_KEY',
    )
  })
})
