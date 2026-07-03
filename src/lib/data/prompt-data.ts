import type { PromptVersion } from '@/lib/types'

export const promptVersions: PromptVersion[] = [
  {
    id: 'pv-rewrite-v1',
    promptId: 'rewrite',
    name: '文章重写基础 Prompt',
    version: 'v1',
    content: '你是写作专家。请帮我改写内容，让它更自然。',
    variables: ['text'],
    changeNote: '初始版本，目标简单但缺少边界和输出格式。',
    createdAt: '2026-06-20',
  },
  {
    id: 'pv-rewrite-v2',
    promptId: 'rewrite',
    name: '文章重写工程化 Prompt',
    version: 'v2',
    content: '你是严谨的写作改写专家。目标：在保留原意的前提下优化表达。输入：原文 text、目标风格 style、目标读者 audience。约束：不得新增事实，不得虚构案例，不确定时说明资料不足。输出格式：Markdown，包含改写正文、修改说明、自检结果。自检：检查是否保留原意、是否符合风格、是否新增事实。',
    variables: ['text', 'style', 'audience'],
    changeNote: '加入目标、输入变量、事实边界、输出格式和自检。',
    createdAt: '2026-06-24',
  },
  {
    id: 'pv-code-v1',
    promptId: 'code-review',
    name: '代码审查基础 Prompt',
    version: 'v1',
    content: '你是代码专家，请审查代码并给出建议。',
    variables: ['code'],
    changeNote: '初始版本，缺少根因和测试要求。',
    createdAt: '2026-06-21',
  },
  {
    id: 'pv-code-v2',
    promptId: 'code-review',
    name: '代码审查根因 Prompt',
    version: 'v2',
    content: '你是严格的软件工程代码审查员。目标：定位根因并给出最小修复。输入：代码 code、报错 error、运行环境 environment。约束：不要无关重构，不要忽略安全风险，不确定时说明缺失信息。输出格式：Markdown，包含根因、风险、修复方案、测试命令、回归风险。示例：遇到 undefined 先检查空值来源。自检：检查是否包含根因、修复、测试和风险。',
    variables: ['code', 'error', 'environment'],
    changeNote: '加入根因定位、最小修复、测试命令和风险自检。',
    createdAt: '2026-06-25',
  },
]


