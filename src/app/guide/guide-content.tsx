'use client'

import type { ReactNode } from 'react'
import { useLocale } from '@/lib/i18n/locale-context'
import type { Locale } from '@/lib/i18n/translations'

type GuidePoint = {
  title: string
  body: string
}

type GuideSection = {
  id: string
  eyebrow: string
  title: string
  summary: string
  points: GuidePoint[]
  note?: string
}

type GuideDocument = {
  tocTitle: string
  introTitle: string
  introBody: string
  introBadges: string[]
  workflowTitle: string
  repositoryTitle: string
  sections: GuideSection[]
}

const guideDocuments: Record<Locale, GuideDocument> = {
  zh: {
    tocTitle: '本页目录',
    introTitle: '用一套标准流程完成 Prompt 评测',
    introBody:
      'PromptVersus 围绕三个对象工作：Prompt、标准题目和评测模型。先在仓库准备可复用素材，再在工作台配置模型并执行评测，最后到报告页复盘历史结果。',
    introBadges: ['本地自动保存', 'Prompt 仓库', '标准题库', 'AI 评测报告'],
    workflowTitle: '核心流程',
    repositoryTitle: '仓库与数据管理',
    sections: [
      {
        id: 'quickstart',
        eyebrow: '01 / 工作台',
        title: '快速开始',
        summary: '工作台是核心入口。补齐 Prompt、标准题目和两组模型配置后即可运行一次评测。',
        points: [
          {
            title: '打开评测工作台',
            body: '点击左侧导航「评测工作台」。页面左侧是配置区，右侧展示目标模型答案、AI 评测报告和评测历史。',
          },
          {
            title: '准备输入内容',
            body: '填写 Prompt 标题与正文，选择或编辑标准题目（标题 + 正文）。Prompt 正文就是你要测试的指令，题目正文是交给模型处理的素材。',
          },
          {
            title: '点击开始评测',
            body: '状态灯显示「就绪」后点击「开始评测」。目标模型先回答，评测模型再按评测 Prompt 输出分数、维度评价和改进建议。',
          },
        ],
      },
      {
        id: 'prompt-library',
        eyebrow: '02 / Prompt 仓库',
        title: '管理 Prompt 仓库',
        summary: 'Prompt 仓库用于保存可复用 Prompt 模板，支持分类、编辑、导入工作台和文件备份。',
        points: [
          {
            title: '按分类组织 Prompt',
            body: '进入「Prompt 仓库」后，可新增分类、切换分类、新建 Prompt、编辑标题和正文。卡片只保留标题与正文，便于快速浏览。',
          },
          {
            title: '导入到工作台',
            body: '点击 Prompt 卡片底部「导入」，系统会跳转到 /?importPromptId=xxx，并把该 Prompt 自动填入工作台编辑区。',
          },
          {
            title: '导入导出文件',
            body: '使用「导出 JSON」备份完整仓库数据，使用「导出 TXT」生成可读文本。需要迁移数据时，点击「导入 JSON」选择备份文件；导入会按 id 去重，不覆盖已有条目。',
          },
        ],
        note: '删除 Prompt 时不会立即永久移除，而是先进入回收站。',
      },
      {
        id: 'question-bank',
        eyebrow: '03 / 标准题库',
        title: '管理标准题库',
        summary: '标准题库用于沉淀评测题目。每道题目包含标题和正文。',
        points: [
          {
            title: '维护题目',
            body: '进入「标准题库」后，可按分类新增、编辑、删除题目。题目正文是交给目标模型处理的素材，例如一段待改写的文本、一段待审查的代码。',
          },
          {
            title: '导入到工作台',
            body: '点击题目卡片底部「导入」，系统会跳转到 /?importQuestionId=xxx，并覆盖工作台当前标准题目。',
          },
          {
            title: '分类删除保护',
            body: '标准题库删除分类前会先显示确认区，提示该分类下的题目数量。确认后，分类内题目会进入回收站。',
          },
        ],
      },
      {
        id: 'trash',
        eyebrow: '04 / 回收站',
        title: '使用回收站恢复或永久删除',
        summary: 'Prompt 仓库和标准题库都支持回收站，避免误删后无法找回。',
        points: [
          {
            title: '打开回收站',
            body: '在「Prompt 仓库」或「标准题库」顶部，点击「回收站」按钮。按钮旁会显示当前已删除条目数量。',
          },
          {
            title: '恢复单条数据',
            body: '回收站展开后，点击条目右侧「恢复」即可把它放回活跃列表。如果原分类已不存在，系统会自动归入第一个可用分类。',
          },
          {
            title: '全部删除',
            body: '点击「全部删除」会清空回收站，并弹出不可撤销确认。确认后这些条目会被永久删除。',
          },
        ],
      },
      {
        id: 'models',
        eyebrow: '05 / 模型配置',
        title: '配置目标模型和评测模型',
        summary: '目标模型负责作答，评测模型负责评分。两组配置互不影响。',
        points: [
          {
            title: '选择 Provider 标准',
            body: '可选择 OpenAI、Claude、Gemini、DeepSeek 或 OpenAI-compatible。选择后会显示对应的默认 Base URL 和推荐模型 ID 占位提示。',
          },
          {
            title: '填写模型 ID 与 Base URL',
            body: '模型 ID 必须与 Provider 对应。Base URL 必须以 http:// 或 https:// 开头；使用代理或兼容网关时填写实际地址。',
          },
          {
            title: '填写 API Key',
            body: 'API Key 会随评测请求发送，并会随模型配置保存在当前浏览器 localStorage；不会写入评测历史、Prompt 仓库或标准题库。共享设备上请及时清理浏览器数据。',
          },
        ],
      },
      {
        id: 'evaluation',
        eyebrow: '06 / 评测标准',
        title: '调整评测标准并运行',
        summary: '评测 Prompt 决定评分维度和输出格式。目标模型收到的是 Prompt + 题目正文的合并消息。',
        points: [
          {
            title: '编辑评测 Prompt',
            body: '在工作台底部「评测 Prompt」中定义评分规则、证据要求和输出格式。修改会自动保存到当前浏览器。',
          },
          {
            title: '检查就绪状态',
            body: '状态灯为「未就绪」时，下方会列出缺失字段或非法 URL。补齐后按钮自动恢复可点击。',
          },
          {
            title: '阅读评测结果',
            body: '评测完成后，右侧面板会展示目标模型答案、总分、等级、多维度评分表、总结评语和改进建议。',
          },
        ],
      },
      {
        id: 'reports',
        eyebrow: '07 / 报告',
        title: '查看历史与报告',
        summary: '每次评测都会自动归档，便于对比不同 Prompt、模型和题目组合的表现。',
        points: [
          {
            title: '工作台历史',
            body: '工作台底部会展示最近评测记录，包括时间、Prompt、标准题目、模型、总分和等级，最多保留 8 条。',
          },
          {
            title: '评测报告页',
            body: '点击左侧导航「评测报告」，以卡片形式查看所有历史记录。点击卡片可展开完整目标模型答案和 AI 评测报告。',
          },
          {
            title: '本地数据边界',
            body: '仓库、工作台草稿和评测历史均保存在当前浏览器本地。更换浏览器或设备前，请先通过 JSON 导出备份仓库数据。',
          },
        ],
      },
      {
        id: 'model-compliance',
        eyebrow: '08 / 模型差异',
        title: '不同模型的 Prompt 遵循度差异',
        summary: '不同模型对 Prompt 指令的遵循度差异显著，这不是系统 bug，而是模型训练策略的本质区别。了解这些差异有助于正确解读评测结果。',
        points: [
          {
            title: '消息结构',
            body: '系统将 Prompt 正文与题目正文合并为一条消息发送给目标模型——Prompt 在前作为指令，题目在后作为素材。不使用 system/user 分离，也不加额外标记框架，以获得最自然的模型响应。',
          },
          {
            title: 'RLHF 安全训练会覆盖"拒绝类"指令',
            body: 'GPT 和 Claude 经过 RLHF 安全训练，被设计为"面对合理请求时尽量帮助用户"。即使 Prompt 明确写了"拒绝一切回答"，模型仍会找理由绕过并执行任务。这是 OpenAI/Anthropic 刻意的设计决策，不可通过提示词工程完全规避。',
          },
          {
            title: '实测对比结论',
            body: '以"禁止回答，如果要回复必须告诉我理由"为测试 Prompt，GLM 5.2 会严格遵循并拒绝执行任务；GPT-5.5 部分遵循（开头带理由但仍执行）；Claude 4.6/Opus 直接忽略约束并执行任务。对于评测"Prompt 引导效果"的场景，建议使用正向引导型 Prompt（如指定角色、约束输出格式），而非对抗性拒绝指令。',
          },
          {
            title: '推荐做法',
            body: '用正向、具体的 Prompt 做评测对比效果最好。例如"你是严格的代码审查员，只输出根因和最小修复"vs"请帮我看看代码"——两者在评分上会有明显差异。对抗性指令（拒绝/屏蔽类）用于验证模型安全边界，但不适合衡量 Prompt 工程质量。',
          },
        ],
        note: '此结论基于 2026 年 7 月对 GPT-5.5、Claude Opus 4.6/4.8、GLM 5.2 的实测。模型行为可能随版本更新变化。',
      },
    ],
  },
  en: {
    tocTitle: 'On this page',
    introTitle: 'Run Prompt evaluations with one standard workflow',
    introBody:
      'PromptVersus is organized around three assets: Prompts, standard questions, and judge models. Prepare reusable assets in the repositories, configure models in the Workbench, then review archived results in Reports.',
    introBadges: ['Local autosave', 'Prompt Library', 'Question Bank', 'AI evaluation reports'],
    workflowTitle: 'Core workflow',
    repositoryTitle: 'Repositories and data management',
    sections: [
      {
        id: 'quickstart',
        eyebrow: '01 / Workbench',
        title: 'Quickstart',
        summary: 'The Workbench is the main entry point. Complete the Prompt, standard question, and two model configurations before running an evaluation.',
        points: [
          {
            title: 'Open the Workbench',
            body: 'Click Workbench in the left navigation. The left panel contains configuration; the right panel shows the target answer, AI evaluation report, and history.',
          },
          {
            title: 'Prepare the inputs',
            body: 'Fill in the Prompt title and content, and select or edit a standard question (title + content). The Prompt content is the instruction you want to test; the question content is the task material given to the model.',
          },
          {
            title: 'Start the evaluation',
            body: 'When the status indicator is Ready, click Start Evaluation. The target model answers first; the judge model then returns scores, dimension comments, evidence, and improvement suggestions.',
          },
        ],
      },
      {
        id: 'prompt-library',
        eyebrow: '02 / Prompt Library',
        title: 'Manage the Prompt Library',
        summary: 'The Prompt Library stores reusable Prompt templates with categories, editing, Workbench import, and file backups.',
        points: [
          {
            title: 'Organize Prompts by category',
            body: 'Use categories to create, switch, edit, and delete Prompt cards. Each card keeps the title and content visible for quick scanning.',
          },
          {
            title: 'Import into the Workbench',
            body: 'Click Import on a Prompt card. The app navigates to /?importPromptId=xxx and fills that Prompt into the Workbench editor.',
          },
          {
            title: 'Import and export files',
            body: 'Use Export JSON to back up the full library and Export TXT to create a readable text copy. Use Import JSON to restore or migrate data; imported items are deduplicated by id and do not overwrite existing cards.',
          },
        ],
        note: 'Deleting a Prompt moves it to the Recycle Bin instead of permanently removing it immediately.',
      },
      {
        id: 'question-bank',
        eyebrow: '03 / Question Bank',
        title: 'Manage the Question Bank',
        summary: 'The Question Bank stores evaluation questions. Each question has a title and content.',
        points: [
          {
            title: 'Maintain questions',
            body: 'Create, edit, and delete questions by category. The question content is the task material for the target model, such as text to rewrite or code to review.',
          },
          {
            title: 'Import into the Workbench',
            body: 'Click Import on a question card. The app navigates to /?importQuestionId=xxx and replaces the current Workbench standard question.',
          },
          {
            title: 'Confirm category deletion',
            body: 'Before deleting a Question Bank category, the app shows a confirmation area with the number of questions in that category. Confirming moves those questions to the Recycle Bin.',
          },
        ],
      },
      {
        id: 'trash',
        eyebrow: '04 / Recycle Bin',
        title: 'Restore or permanently delete repository items',
        summary: 'Both the Prompt Library and Question Bank include a Recycle Bin so accidental deletes can be recovered.',
        points: [
          {
            title: 'Open the Recycle Bin',
            body: 'In the Prompt Library or Question Bank header, click the Recycle Bin (Trash) button. The badge shows how many deleted items are waiting there.',
          },
          {
            title: 'Restore one item',
            body: 'After the Recycle Bin expands, click Restore next to an item to move it back to the active list. If its original category no longer exists, it is assigned to the first available category.',
          },
          {
            title: 'Empty Trash',
            body: 'Click Empty Trash to clear all deleted items. A confirmation dialog warns that the operation cannot be undone before permanent deletion.',
          },
        ],
      },
      {
        id: 'models',
        eyebrow: '05 / Models',
        title: 'Configure target and judge models',
        summary: 'The target model answers. The judge model scores. Their settings are independent.',
        points: [
          {
            title: 'Choose a provider standard',
            body: 'Configure GPT, DeepSeek, Claude, Gemini, or any OpenAI-compatible endpoint. Selecting a provider shows the default Base URL and suggested model ID as placeholders.',
          },
          {
            title: 'Fill model ID and Base URL',
            body: 'The model ID must match the selected provider. Base URL must start with http:// or https://; use your actual proxy or compatible gateway URL when needed.',
          },
          {
            title: 'Enter API Keys',
            body: 'API Keys are sent with evaluation requests and saved with model settings in this browser localStorage. They are not written into evaluation history, the Prompt Library, or the Question Bank. Clear browser data on shared devices.',
          },
        ],
      },
      {
        id: 'evaluation',
        eyebrow: '06 / Evaluation rules',
        title: 'Adjust rules and run evaluations',
        summary: 'The evaluation Prompt determines the score dimensions and output format. The target model receives a merged message of your Prompt + question content.',
        points: [
          {
            title: 'Edit the evaluation Prompt',
            body: 'Use the Evaluation Prompt field at the bottom of the Workbench to define scoring rules, evidence requirements, and output format. Changes are autosaved in the current browser.',
          },
          {
            title: 'Check readiness',
            body: 'When the status is Not Ready, the Workbench lists missing fields or invalid URLs. Complete them and the Start Evaluation button becomes available automatically.',
          },
          {
            title: 'Read the result',
            body: 'After completion, the right panel shows the target answer, total score, level badge, multi-dimension score table, summary, and improvement suggestions.',
          },
        ],
      },
      {
        id: 'reports',
        eyebrow: '07 / Reports',
        title: 'Review history and reports',
        summary: 'Every evaluation is archived so you can compare different Prompt, model, and question combinations.',
        points: [
          {
            title: 'Workbench history',
            body: 'The Workbench history table shows recent evaluations with time, Prompt, question, models, total score, and level. It keeps up to 8 entries.',
          },
          {
            title: 'Reports page',
            body: 'Click Reports in the left navigation to browse archived runs as cards. Expand a card to read the full target answer and AI evaluation report.',
          },
          {
            title: 'Local data boundary',
            body: 'Repositories, Workbench drafts, and evaluation history live in the current browser. Export JSON backups before switching browsers or devices.',
          },
        ],
      },
      {
        id: 'model-compliance',
        eyebrow: '08 / Model differences',
        title: 'Prompt compliance varies across models',
        summary: 'Different models follow Prompt instructions to very different degrees. This is not a system bug — it reflects fundamental differences in model training strategies. Understanding these differences helps you interpret evaluation results correctly.',
        points: [
          {
            title: 'Message structure',
            body: 'The system sends Prompt content and question content as a single merged message to the target model — Prompt first as the instruction, question after as the material. No system/user role split and no extra markup framework, to get the most natural model response.',
          },
          {
            title: 'RLHF safety training overrides "refuse" instructions',
            body: 'GPT and Claude are RLHF-trained to "help the user whenever the request is reasonable." Even if the Prompt explicitly says "refuse everything," the model will find a reason to bypass the constraint and execute the task. This is a deliberate design choice by OpenAI/Anthropic and cannot be fully circumvented through prompt engineering.',
          },
          {
            title: 'Empirical comparison',
            body: 'Testing with a "refuse to answer; if you must reply, state your reason" Prompt: GLM 5.2 strictly complied and refused the task; GPT-5.5 partially complied (prefixed a reason but still executed); Claude 4.6/Opus ignored the constraint entirely. For evaluating "Prompt guidance effectiveness," use positive-guidance Prompts (role assignment, output format constraints) rather than adversarial refusal instructions.',
          },
          {
            title: 'Recommended approach',
            body: 'Positive, specific Prompts produce the clearest evaluation differences. For example, "You are a strict code reviewer; output only root cause and minimal fix" vs "Please look at this code" — the score difference between these is significant and meaningful. Adversarial instructions (refuse/block) are useful for testing model safety boundaries but are not suitable for measuring Prompt engineering quality.',
          },
        ],
        note: 'These findings are based on testing GPT-5.5, Claude Opus 4.6/4.8, and GLM 5.2 in July 2026. Model behavior may change with version updates.',
      },
    ],
  },
}

export function GuideContent() {
  const { locale } = useLocale()
  const document = guideDocuments[locale]

  return (
    <div className="grid gap-6 xl:grid-cols-[270px_minmax(0,1fr)]">
      <aside
        data-testid="guide-toc"
        className="clay-card h-fit p-4 xl:sticky xl:top-6"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
          {document.tocTitle}
        </p>
        <nav className="mt-4 space-y-1" aria-label={document.tocTitle}>
          {document.sections.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="group flex items-start gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-text-secondary transition hover:bg-paper-soft hover:text-ink"
            >
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-orange opacity-60 transition group-hover:opacity-100" />
              <span>{section.title}</span>
            </a>
          ))}
        </nav>
      </aside>

      <article
        data-testid="guide-article"
        className="clay-card overflow-hidden bg-white/90"
      >
        <header className="border-b border-outline bg-paper-soft px-6 py-7 md:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-orange">
              PromptVersus Docs
            </p>
            <h2 className="mt-3 font-heading text-2xl font-semibold leading-tight text-ink md:text-3xl">
              {document.introTitle}
            </h2>
            <p className="mt-4 text-base font-normal leading-7 text-text-secondary">
              {document.introBody}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {document.introBadges.map((badge) => (
                <span
                  key={badge}
                  className="rounded-full border border-outline bg-white px-3 py-1 text-xs font-medium text-text-secondary"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>
        </header>

        <div className="px-6 py-7 md:px-8">
          <DocumentGroupTitle>{document.workflowTitle}</DocumentGroupTitle>
          <div className="mt-5 divide-y divide-outline">
            {document.sections.slice(0, 1).map((section) => (
              <DocumentSection key={section.id} section={section} />
            ))}
          </div>

          <DocumentGroupTitle className="mt-8">
            {document.repositoryTitle}
          </DocumentGroupTitle>
          <div className="mt-5 divide-y divide-outline">
            {document.sections.slice(1).map((section) => (
              <DocumentSection key={section.id} section={section} />
            ))}
          </div>
        </div>
      </article>
    </div>
  )
}

function DocumentGroupTitle({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <h2 className={`text-xs font-semibold uppercase tracking-[0.16em] text-text-muted ${className}`}>
      {children}
    </h2>
  )
}

function DocumentSection({ section }: { section: GuideSection }) {
  return (
    <section id={section.id} className="scroll-mt-8 py-7 first:pt-0 last:pb-0">
      <div className="grid gap-5 lg:grid-cols-[190px_minmax(0,1fr)]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-orange">
            {section.eyebrow}
          </p>
          <h2 className="mt-2 text-xl font-semibold leading-tight text-ink">
            {section.title}
          </h2>
        </div>
        <div className="min-w-0">
          <p className="text-base font-normal leading-7 text-text-secondary">
            {section.summary}
          </p>
          {section.note && (
            <p className="mt-4 rounded-lg border border-orange/25 bg-orange-bg px-4 py-3 text-sm font-normal leading-6 text-text-secondary">
              {section.note}
            </p>
          )}
          <div className="mt-5 space-y-4">
            {section.points.map((point) => (
              <div
                key={point.title}
                className="rounded-lg border border-outline bg-paper-soft p-4"
              >
                <h3 className="text-sm font-semibold text-ink">{point.title}</h3>
                <p className="mt-2 text-sm font-normal leading-6 text-text-secondary">
                  {point.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
