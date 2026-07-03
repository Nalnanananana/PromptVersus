<div align="center">

# PromptVersus

**Don't just tell whether a prompt is good — automatically make it better.**

An open-source workbench to evaluate, compare, and auto-optimize your prompts. Bring your own API key, let one model answer and a second model score it, then let PromptVersus iterate toward the best prompt — all local-first, with your keys and data never leaving your machine.

[English](./README.md) · [简体中文](./README.zh-CN.md)

</div>

<p align="center">
  <img src="./readme_assets/workbench-en.png" alt="PromptVersus workbench" width="820" />
</p>

---

## Why PromptVersus

Prompt engineering is hard to measure. You tweak a prompt, the answer "feels" better, but you have no repeatable way to prove it — let alone improve it systematically. PromptVersus treats prompts as testable assets and closes the loop:

- **Target model** answers a standard question using your prompt.
- **Judge model** scores that answer with a structured rubric (per-dimension scores, summary, suggestions).
- The score reflects **how well your prompt guided the model** — not just whether the answer looks fluent.
- **Optimizer model** reads the deductions and rewrites the prompt, then the whole thing runs again — round after round — until the best version emerges.

If your prompt is vague, the score drops. If it is well-engineered, the score reflects that. And instead of stopping at a number, PromptVersus can iterate toward a better prompt on its own.

## Features

- **🔄 Auto-optimization loop (flagship)** — this is the core idea: let the model improve your prompt for you. The target model answers, the judge scores and explains the deductions, and an optimizer model rewrites the prompt from that feedback. It repeats this across multiple rounds and automatically keeps the highest-scoring version — not just the last one. Round budget and abort are built in.
- **🎯 Two-model, prompt-aware evaluation** — a target model produces an answer and a judge model returns a structured JSON verdict (total score, level, per-dimension breakdown, summary, and suggestions). The judge scores *how well your prompt guided the model*, so a fluent answer from a vague prompt does not get a free high score.
- **📊 Stability check** — run the same prompt several times (repeatable testing) and see the score spread. Tells you whether a good result was real or just luck.
- **⚔️ Prompt A/B versus** — run two prompts on the same question head to head and read the exact score delta.
- **🗂️ Prompt Library & Question Bank — your curated, reusable test suite.** Save the prompts and questions you find effective into categorized repositories, then **one-click import** any of them straight into the workbench to test immediately. **Pin** your best ones to the top, search across categories, import/export as JSON/TXT, and restore mistakes from the recycle bin. Your library grows into a battle-tested asset instead of scattered snippets.
- **🔌 Bring your own provider** — works with any OpenAI-compatible endpoint, plus Anthropic, Gemini, and DeepSeek adapters. A built-in Mock Provider lets you try every feature with zero cost and no API key.
- **🔒 Local-first & private** — prompts, questions, and evaluation history live in your browser's `localStorage`. API keys are sent only with the outgoing evaluation request and are never persisted.
- **📁 History & reports** — every run and optimization is archived locally; filter, sort, and compare runs of the same prompt over time.
- **Resilient & bilingual** — an evaluation keeps running even if you navigate away and come back, and the whole UI switches between English and 简体中文.

## Quick Start

Requirements: Node.js 18.18+ (or 20+).

```bash
git clone https://github.com/Nalnanananana/PromptVersus.git
cd PromptVersus
npm install
npm run dev
```

Open <http://localhost:3000>. You can start immediately with the **Mock Provider** (no API key needed), or plug in a real provider in the config panel.

## How It Works

```
Your Prompt ──(system)──►  Target Model  ──answer──►  Judge Model ──►  Structured Score
Standard Question ──(user input)──┘                      ▲                (0–100 + dimensions
Evaluation Focus ────────────────────────────────────────┘                 + summary + tips)
```

- The **standard question** is treated as pure input material. What to *do* with it is decided entirely by your prompt.
- The **evaluation focus** is sent only to the judge model, never to the target model, so it cannot leak the rubric to the model being tested.
- The judge returns strict JSON; malformed output is rejected rather than silently scored.

The auto-optimization loop wraps this cycle and drives it forward on its own:

```
        ┌──────────────────────────────────────────────────────┐
        ▼                                                        │
  Current Prompt ──► Evaluate (target + judge) ──► Score + deductions
        ▲                                                        │
        │                                                        ▼
  Optimizer Model ◄────────── rewrite from feedback ◄─── keep best-scoring version
        (repeat until the round budget is reached — the best prompt wins, not the last)
```

## Screenshots

| Guide | Prompt Library |
| --- | --- |
| ![Guide](./readme_assets/guide-en.png) | ![Prompt Library](./readme_assets/prompt-library-en.png) |

## Configuration & Security

- **API keys** are entered in the config panel and sent only with the outgoing evaluation request. They are never written to `localStorage`, the prompt library, or history.
- **SSRF protection**: the server-side evaluation route validates every provider Base URL and blocks loopback, private, and link-local addresses (including cloud metadata endpoints). To connect to a local gateway during development, set:

  ```bash
  ALLOW_PRIVATE_PROVIDER_URL=true
  ```

  Do **not** enable this on a publicly deployed instance.
- This is a **local-first** tool. If you deploy it as a shared/public service, add network-level egress controls in addition to the built-in guard.

## Tech Stack

- Next.js 16 (App Router) · React 19 · TypeScript
- Tailwind CSS (Claymorphism design system)
- Zod for request validation
- Vitest + Testing Library

## Scripts

```bash
npm run dev      # start the dev server
npm run build    # production build
npm start        # run the production build
npm test         # run the test suite
```

## Roadmap

Already shipped: two-model evaluation, prompt-aware scoring, the auto-optimization loop, stability checks, prompt A/B versus, and the prompt/question repositories. Next up:

- [ ] **Cross-model arena** — send one prompt to several models at once and compare side by side.
- [ ] **Cost caps & live spend display** — hard per-run token/cost limits with a running total during optimization.
- [ ] **RAG evaluation, Agent evaluation, and regression testing** (community contributions welcome).
- [ ] Provider-level RPM/TPM rate limiting; one-click Vercel deploy plus a hosted demo.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request. In short: open an issue to discuss non-trivial changes, keep PRs focused, add tests for new behavior, and make sure `npm test` and `npm run build` pass.

## License

[MIT](./LICENSE) © PromptVersus contributors
