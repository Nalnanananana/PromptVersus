<div align="center">

# PromptVersus

**不只告诉你 Prompt 好不好，还帮你自动改到最好。**

一个开源的 Prompt 评测、对比与自动优化工作台。填入你自己的 API Key，让一个模型作答、另一个模型打分，再让 PromptVersus 迭代出最优 Prompt——本地优先，你的 Key 和数据不离开本机。

[English](./README.md) · [简体中文](./README.zh-CN.md)

</div>

<p align="center">
  <img src="./readme_assets/workbench.png" alt="PromptVersus 工作台" width="820" />
</p>

---

## 为什么做 PromptVersus

Prompt 工程很难量化。你改了一版 Prompt，答案「感觉」更好了，却没有可复现的方式证明它真的更好。PromptVersus 把 Prompt 当作可测试的资产：

- **目标模型**用你的 Prompt 回答一道标准题目。
- **评测模型**用结构化评分标准给这个答案打分（分维度得分、总结、改进建议）。
- 分数反映的是**你的 Prompt 对模型的引导效果**，而不仅仅是答案读起来是否流畅。

如果 Prompt 含糊，分数就会下降；如果 Prompt 工程化到位，分数会如实体现。这正是本工具的核心价值。

## 功能特性

- **双模型评测**——目标模型产出答案，评测模型返回结构化 JSON 结论（总分、等级、分维度拆解、总结、改进建议）。
- **面向 Prompt 的打分**——评测模型被要求判断「答案是否真正遵循了你的 Prompt」，因此「烂 Prompt 却蒙对答案」不会白拿高分。
- **Prompt 仓库 & 标准题库**——按类别管理可复用的 Prompt 和评测题目，支持导入/导出（JSON/TXT）、搜索、置顶、分页和回收站。
- **自带 Provider**——支持任意 OpenAI 兼容端点，另有 Anthropic、Gemini、DeepSeek 适配器。内置 Mock Provider 让你零成本、无需 Key 即可体验全部流程。
- **本地优先 & 隐私**——Prompt、题目、评测历史都存在浏览器 `localStorage`；API Key 只随本次评测请求发送，绝不落盘。
- **评测历史 & 报告**——每次评测自动归档到本地；可筛选、排序，并对同一 Prompt 的多次评测做对比。
- **中英双语界面**——完整的 English / 简体中文 切换。
- **评测不中断**——即使你切到其它页面再回来，正在进行的评测仍会继续。

## 快速开始

环境要求：Node.js 18.18+（或 20+）。

```bash
git clone https://github.com/your-name/promptversus.git
cd promptversus
npm install
npm run dev
```

打开 <http://localhost:3000>。你可以直接用 **Mock Provider**（无需 API Key）上手，或在配置面板接入真实模型。

## 工作原理

```
你的 Prompt ──(system)──►  目标模型  ──答案──►  评测模型 ──►  结构化评分
标准题目 ──(用户输入)──┘                          ▲              (0–100 + 维度
评分关注点 ─────────────────────────────────────┘               + 总结 + 建议)
```

- **标准题目**被当作纯输入素材，「拿它做什么」完全由你的 Prompt 决定。
- **评分关注点**只发送给评测模型，绝不发给目标模型，避免把评分标准泄漏给被测模型。
- 评测模型必须返回严格 JSON；格式非法会被拒绝，而不是被静默打分。

## 界面截图

| 指南 | Prompt 仓库 |
| --- | --- |
| ![指南](./readme_assets/guide-en.png) | ![Prompt 仓库](./readme_assets/prompt-library-en.png) |

## 配置与安全

- **API Key** 在配置面板填写，只随本次评测请求发送，绝不写入 `localStorage`、Prompt 仓库或历史。
- **SSRF 防护**：服务端评测路由会校验每个 Provider 的 Base URL，拦截环回、私有、链路本地地址（含云 metadata 端点）。开发时若需对接本地网关，可设置：

  ```bash
  ALLOW_PRIVATE_PROVIDER_URL=true
  ```

  **请勿**在公开部署的实例上开启此开关。
- 这是一个**本地优先**的工具。若你将它部署为共享/公开服务，请在内置防护之外再加网络层的出站限制。

## 技术栈

- Next.js 16（App Router）· React 19 · TypeScript
- Tailwind CSS（Claymorphism 设计系统）
- Zod 请求校验
- Vitest + Testing Library

## 常用命令

```bash
npm run dev      # 启动开发服务器
npm run build    # 生产构建
npm start        # 运行生产构建
npm test         # 运行测试
```

## 路线图

- [ ] **Prompt A/B 对比**——两个 Prompt 同题并排跑，直接看分差。
- [ ] **稳定性检测**——同一 Prompt 多跑几次，测量分数波动。
- [ ] **自动优化闭环**——批量打分 → 把答案和各维度扣分喂给优化模型 → 生成改进版 Prompt → 迭代 → 返回历史最高分那版（带硬成本上限和实时花费显示）。这是旗舰方向。
- [ ] 跨模型擂台——一个 Prompt 发给多个模型对比。
- [ ] RAG 评测、Agent 评测、回归测试（欢迎社区贡献）。
- [ ] 内置示例数据双语化；Provider 级 RPM/TPM 限流；一键 Vercel 部署 + 在线 Demo。

## 参与贡献

欢迎贡献。提交 PR 前请先阅读 [CONTRIBUTING.md](./CONTRIBUTING.md)。简而言之：较大改动请先开 issue 讨论，PR 保持聚焦，为新行为补测试，并确保 `npm test` 和 `npm run build` 通过。

## 许可证

[MIT](./LICENSE) © PromptVersus contributors
