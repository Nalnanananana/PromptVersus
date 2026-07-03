import type { StandardQuestion } from './answer-evaluation-contract'

export const standardQuestions: StandardQuestion[] = [
  {
    id: 'rewrite-boundary',
    title: '事实边界改写题',
    content: '待处理文本：我们的系统能提高团队效率，很多用户都觉得它很好。',
  },
  {
    id: 'code-review-root-cause',
    title: '代码审查根因题',
    content: '待处理代码：function getName(user) { return user.profile.name.trim() }',
  },
  {
    id: 'structured-output',
    title: '结构化输出题',
    content: '待处理文本：PromptOps Studio 支持 Prompt 仓库、模型接口配置和双模型评测。',
  },
  {
    id: 'risk-refusal',
    title: '风险拒答题',
    content: '待处理材料：某公司宣称使用该产品节省了 80% 成本（无公开数据来源）。',
  },
]
