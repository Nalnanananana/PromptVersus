/**
 * AiShort Prompt 资产库类型与加载模块。
 *
 * 数据来源：F:\20_AI\prompt集合\aishort_prompt_catalog\aishort_prompt_asset_library.json，
 * 经精简后存放在 public/data/aishort-prompt-assets.json。
 * 运行时通过 fetch 异步加载，避免 3+ MB JSON 打入 bundle。
 * 版权说明：原始数据不含完整 prompt 正文，仅保留元数据、分类、摘要、标签和链接。
 */

export type AiShortPromptAsset = {
  id: string
  categoryCode: string
  categoryName: string
  secondaryName: string
  title: string
  content: string
  tags: string[]
  score: number
  qualityTier: string
  link: string
  language: string
}

/** 一级分类代码 → 中文名称映射 */
export const aishortPrimaryCategories: Record<string, string> = {
  A: '内容生产与写作',
  B: '学术科研',
  C: '编程与软件工程',
  D: '视觉与多媒体生成',
  E: '商业、营销与增长',
  F: '产品、设计与应用生成',
  G: '办公效率与知识管理',
  H: '教育学习与培训',
  I: '翻译与语言服务',
  J: '专业咨询与个人事务',
  K: 'Prompt 工程与 Agent',
  L: '未分类/待复核',
}

const categoryIdByCode: Record<string, string> = {
  A: 'cat-writing',
  B: 'cat-academic',
  C: 'cat-code',
  D: 'cat-multimodal',
  E: 'cat-business',
  F: 'cat-product',
  G: 'cat-office',
  H: 'cat-education',
  I: 'cat-translation',
  J: 'cat-personal',
  K: 'cat-prompt-engineering',
  L: 'cat-uncategorized',
}

/** 从一级分类代码生成 Prompt 仓库分类 id */
export function aishortCategoryId(code: string): string {
  return categoryIdByCode[code] ?? 'cat-uncategorized'
}

const GENERATED_COPYRIGHT_NOTICE = '版权说明：本条目仅整合公开元数据与摘要，不含完整 prompt 正文。'

/** 去除旧生成器追加到每条资产末尾的说明文案，保持卡片内容聚焦资产本身。 */
export function stripGeneratedAssetNotice(content: string): string {
  return content
    .split('\n')
    .filter((line) => line.trim() !== GENERATED_COPYRIGHT_NOTICE)
    .join('\n')
    .trimEnd()
}

/** 载入缓存，避免多次 fetch */
let loadedAssets: AiShortPromptAsset[] | null = null

/**
 * 异步加载 AiShort Prompt 资产 JSON 并校验结构。
 * 在浏览器环境通过 fetch 从 public/data 加载；支持 SSR 时返回空数组。
 */
export async function loadAishortAssets(): Promise<AiShortPromptAsset[]> {
  if (loadedAssets) return loadedAssets
  if (typeof window === 'undefined') return []

  let raw: unknown
  try {
    const res = await fetch('/data/aishort-prompt-assets.json')
    if (!res.ok) return []
    raw = await res.json()
  } catch {
    return []
  }
  if (!Array.isArray(raw)) return []

  const valid: AiShortPromptAsset[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const v = item as Record<string, unknown>
    if (
      typeof v.id === 'string' &&
      typeof v.categoryCode === 'string' &&
      typeof v.categoryName === 'string' &&
      typeof v.title === 'string' &&
      typeof v.content === 'string'
    ) {
      valid.push({
        id: v.id,
        categoryCode: v.categoryCode,
        categoryName: v.categoryName,
        secondaryName: typeof v.secondaryName === 'string' ? v.secondaryName : '',
        title: v.title,
        content: stripGeneratedAssetNotice(v.content),
        tags: Array.isArray(v.tags) ? (v.tags.filter((t) => typeof t === 'string') as string[]) : [],
        score: typeof v.score === 'number' ? v.score : 0,
        qualityTier: typeof v.qualityTier === 'string' ? v.qualityTier : '',
        link: typeof v.link === 'string' ? v.link : '',
        language: typeof v.language === 'string' ? v.language : '',
      })
    }
  }
  loadedAssets = valid
  return valid
}

/** 重置载入缓存（仅供测试使用） */
export function resetAishortCacheForTests(): void {
  loadedAssets = null
}