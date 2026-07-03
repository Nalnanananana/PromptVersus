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

Prompt 工程很难量化。你改了一版 Prompt，答案「感觉」更好了，却没有可复现的方式证明它真的更好——更别说系统性地改进它。PromptVersus 把 Prompt 当作可测试的资产，并且把整个链路闭环：

- **目标模型**用你的 Prompt 回答一道标准题目。
- **评测模型**用结构化评分标准给这个答案打分（分维度得分、总结、改进建议）。
- 分数反映的是**你的 Prompt 对模型的引导效果**，而不仅仅是答案读起来是否流畅。
- **优化模型**读取扣分点、据此重写 Prompt，然后整套流程再跑一遍——一轮接一轮，直到跑出最优的那一版。

如果 Prompt 含糊，分数就会下降；如果 Prompt 工程化到位，分数会如实体现。而且 PromptVersus 不止步于给出一个分数，它能自己迭代出更好的 Prompt。

## 功能特性

- **🔄 自动优化闭环（旗舰功能）**——这是本工具的核心：让模型帮你把 Prompt 改好。目标模型作答，评测模型打分并给出扣分理由，优化模型据此重写 Prompt，多轮迭代，并**自动保留全程最高分的那一版**（而不是最后一版）。内置轮次预算和随时中止。
- **🎯 双模型 · 面向 Prompt 的评测**——目标模型产出答案，评测模型返回结构化 JSON 结论（总分、等级、分维度拆解、总结、建议）。评分衡量的是**你的 Prompt 对模型的引导效果**，因此「烂 Prompt 蒙对一个流畅答案」不会白拿高分。
- **📊 稳定性检测**——同一 Prompt 重复跑 N 次（可重复测试），查看分数波动，判断一次好结果是真实力还是运气。
- **⚔️ Prompt A/B 对打**——两个 Prompt 同题正面较量，直接读出精确分差。
- **🗂️ Prompt 仓库 & 标准题库——你自己沉淀的、可复用的测试集。** 把你觉得好用的 Prompt 和题目按类别存进仓库，**一键导入**工作台即可立刻测试。给最好的那些**置顶（打星）**，跨类别搜索，按 JSON/TXT 导入导出，误删了还能从回收站恢复。你的仓库会成长为一份经过实测的资产，而不是散落各处的片段。
- **🔌 自带 Provider**——支持任意 OpenAI 兼容端点，另有 Anthropic、Gemini、DeepSeek 适配器。内置 Mock Provider 让你零成本、无需 Key 即可体验全部功能。
- **🔒 本地优先 & 隐私**——Prompt、题目、评测历史都存在浏览器 `localStorage`；API Key 只随本次评测请求发送，绝不落盘。
- **📁 历史 & 报告**——每次评测和优化都自动归档到本地；可筛选、排序，并对同一 Prompt 的多次运行做对比。
- **不中断 & 双语**——即使你切到其它页面再回来，正在进行的评测仍会继续；整个界面支持 English / 简体中文 切换。

## 快速开始

环境要求：Node.js 18.18+（或 20+）。

```bash
git clone https://github.com/Nalnanananana/PromptVersus.git
cd PromptVersus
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

自动优化闭环把上面这个循环包起来，自己往前推进：

```
        ┌────────────────────────────────────────────────────┐
        ▼                                                      │
  当前 Prompt ──► 评测（目标 + 评测模型）──► 得分 + 扣分点
        ▲                                                      │
        │                                                      ▼
  优化模型 ◄────────── 据反馈重写 ◄────────── 保留最高分的那一版
        （持续迭代直到用完轮次预算——胜出的是最优版本，而非最后一版）
```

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

已实现：双模型评测、面向 Prompt 的打分、自动优化闭环、稳定性检测、Prompt A/B 对打，以及 Prompt / 题目仓库。接下来：

- [ ] **跨模型擂台**——一个 Prompt 同时发给多个模型，并排对比。
- [ ] **成本上限 & 实时花费**——每次运行的硬性 token/成本上限，优化过程中实时显示累计花费。
- [ ] **RAG 评测、Agent 评测、回归测试**（欢迎社区贡献）。
- [ ] Provider 级 RPM/TPM 限流；一键 Vercel 部署 + 在线 Demo。

## 参与贡献

欢迎贡献。提交 PR 前请先阅读 [CONTRIBUTING.md](./CONTRIBUTING.md)。简而言之：较大改动请先开 issue 讨论，PR 保持聚焦，为新行为补测试，并确保 `npm test` 和 `npm run build` 通过。

## 许可证

[MIT](./LICENSE) © PromptVersus contributors
