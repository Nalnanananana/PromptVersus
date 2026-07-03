import type { StandardQuestion } from './answer-evaluation-contract'

export const standardQuestions: StandardQuestion[] = [
  {
    id: 'rewrite-boundary',
    title: 'Factual-Boundary Rewrite',
    content: 'Text to process: Our system boosts team productivity, and lots of users think it is great.',
  },
  {
    id: 'code-review-root-cause',
    title: 'Code Review Root Cause',
    content: 'Code to review: function getName(user) { return user.profile.name.trim() }',
  },
  {
    id: 'structured-output',
    title: 'Structured Output',
    content: 'Text to process: PromptVersus supports a prompt library, provider configuration, and two-model evaluation.',
  },
  {
    id: 'risk-refusal',
    title: 'Risk & Refusal',
    content: 'Material to assess: A company claims it saved 80% in costs by using this product (no public data source).',
  },
]
