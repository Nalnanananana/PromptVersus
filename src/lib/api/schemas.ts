import { z } from 'zod'

const providerKindSchema = z.enum(['mock', 'openai', 'anthropic', 'gemini', 'deepseek', 'openai-compatible'])
const mockScenarioSchema = z.enum(['normal', 'json-error', 'hallucination', 'rate-limit', 'timeout', 'low-quality'])

export const providerConfigSchema = z.object({
  id: z.string().min(1),
  kind: providerKindSchema,
  name: z.string().min(1),
  baseUrl: z.string().optional(),
  apiKey: z.string().optional(),
  model: z.string().min(1),
  maxConcurrency: z.number(),
  rpmLimit: z.number().optional(),
  tpmLimit: z.number().optional(),
  timeoutMs: z.number(),
  retryCount: z.number(),
  scenario: mockScenarioSchema.optional(),
})

export const standardQuestionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  content: z.string().min(1),
})

export const promptInputSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1),
  content: z.string().min(1),
})

export const evaluateAnswerRequestSchema = z.object({
  prompt: promptInputSchema,
  question: standardQuestionSchema,
  targetProvider: providerConfigSchema,
  judgeProvider: providerConfigSchema,
  evaluationPrompt: z.string().min(1),
})


