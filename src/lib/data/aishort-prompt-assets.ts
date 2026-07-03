/**
 * AiShort prompt-asset library: types and loader.
 *
 * The curated dataset lives in public/data/aishort-prompt-assets.json and is
 * fetched asynchronously at runtime so the JSON never ends up in the bundle.
 * Only metadata, categories, summaries, tags, and links are kept — never the
 * full third-party prompt bodies.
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

/** Primary category code → display name. */
export const aishortPrimaryCategories: Record<string, string> = {
  A: 'Content & Writing',
  B: 'Academic & Research',
  C: 'Coding & Software Engineering',
  D: 'Visual & Multimedia',
  E: 'Business, Marketing & Growth',
  F: 'Product, Design & App Building',
  G: 'Office & Knowledge Management',
  H: 'Education & Training',
  I: 'Translation & Language',
  J: 'Consulting & Personal',
  K: 'Prompt Engineering & Agents',
  L: 'Uncategorized / Review',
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

/** Map a primary category code to a prompt-repository category id. */
export function aishortCategoryId(code: string): string {
  return categoryIdByCode[code] ?? 'cat-uncategorized'
}

const GENERATED_COPYRIGHT_NOTICE = 'Note: this entry only aggregates public metadata and a summary; it does not include the full prompt body.'

/** Strip the legacy notice some generators appended to each asset, keeping the card focused on the asset itself. */
export function stripGeneratedAssetNotice(content: string): string {
  return content
    .split('\n')
    .filter((line) => line.trim() !== GENERATED_COPYRIGHT_NOTICE)
    .join('\n')
    .trimEnd()
}

/** Load cache to avoid repeated fetches. */
let loadedAssets: AiShortPromptAsset[] | null = null

/**
 * Asynchronously load and validate the AiShort prompt-asset JSON.
 * In the browser it is fetched from public/data; during SSR it returns an empty array.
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

/** Reset the load cache (test-only). */
export function resetAishortCacheForTests(): void {
  loadedAssets = null
}