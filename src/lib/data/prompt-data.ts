import type { PromptVersion } from '@/lib/types'

export const promptVersions: PromptVersion[] = [
  {
    id: 'pv-rewrite-v1',
    promptId: 'rewrite',
    name: 'Article Rewrite — Basic Prompt',
    version: 'v1',
    content: 'You are a writing expert. Please rewrite the content to make it read more naturally.',
    variables: ['text'],
    changeNote: 'Initial version. Simple goal, but no boundaries or output format.',
    createdAt: '2026-06-20',
  },
  {
    id: 'pv-rewrite-v2',
    promptId: 'rewrite',
    name: 'Article Rewrite — Engineered Prompt',
    version: 'v2',
    content: 'You are a rigorous rewriting editor. Goal: improve the wording while preserving the original meaning. Inputs: the source text `text`, target style `style`, and target audience `audience`. Constraints: do not add new facts, do not invent examples, and state when information is insufficient. Output format: Markdown containing the rewritten text, a change summary, and a self-check. Self-check: verify that the meaning is preserved, the style matches, and no new facts were introduced.',
    variables: ['text', 'style', 'audience'],
    changeNote: 'Added goal, input variables, factual boundaries, output format, and a self-check.',
    createdAt: '2026-06-24',
  },
  {
    id: 'pv-code-v1',
    promptId: 'code-review',
    name: 'Code Review — Basic Prompt',
    version: 'v1',
    content: 'You are a code expert. Please review the code and give suggestions.',
    variables: ['code'],
    changeNote: 'Initial version. Missing root-cause analysis and test requirements.',
    createdAt: '2026-06-21',
  },
  {
    id: 'pv-code-v2',
    promptId: 'code-review',
    name: 'Code Review — Root-Cause Prompt',
    version: 'v2',
    content: 'You are a strict software-engineering code reviewer. Goal: locate the root cause and propose the minimal fix. Inputs: the code `code`, the error `error`, and the runtime `environment`. Constraints: no unrelated refactoring, do not ignore security risks, and state when information is missing. Output format: Markdown containing the root cause, risks, the fix, test commands, and regression risk. Example: when you hit `undefined`, first check where the null value comes from. Self-check: verify the answer includes the root cause, the fix, tests, and risks.',
    variables: ['code', 'error', 'environment'],
    changeNote: 'Added root-cause analysis, minimal fix, test commands, and a risk self-check.',
    createdAt: '2026-06-25',
  },
]
