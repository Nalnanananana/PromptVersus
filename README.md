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

Prompt engineering is hard to measure. You tweak a prompt, the answer "feels" better, but you have no repeatable way to prove it. PromptVersus treats prompts as testable assets:

- **Target model** answers a standard question using your prompt.
- **Judge model** scores that answer with a structured rubric (per-dimension scores, summary, suggestions).
- The score reflects **how well your prompt guided the model** — not just whether the answer looks fluent.

If your prompt is vague, the score drops. If it is well-engineered, the score reflects that. That is the whole point.

## Features

- **Two-model evaluation** — a target model produces an answer, a judge model returns a structured JSON verdict (total score, level, per-dimension breakdown, summary, and improvement suggestions).
- **Prompt-aware scoring** — the judge is instructed to evaluate whether the answer actually followed your prompt, so a good answer from a bad prompt does not get a free high score.
- **Prompt Library & Question Bank** — organize reusable prompts and evaluation questions by category, with import/export (JSON/TXT), search, pinning, pagination, and a recycle bin.
- **Bring your own provider** — works with any OpenAI-compatible endpoint, plus Anthropic, Gemini, and DeepSeek adapters. A built-in Mock Provider lets you try everything with zero cost and no API key.
- **Local-first & private** — prompts, questions, and evaluation history live in your browser's `localStorage`. API keys are sent only with the evaluation request and are never persisted.
- **Evaluation history & reports** — every run is archived locally; filter, sort, and compare runs of the same prompt over time.
- **Bilingual UI** — full English / 简体中文 switch.
- **Resilient runs** — an evaluation keeps running even if you navigate to another page and come back.

## Quick Start

Requirements: Node.js 18.18+ (or 20+).

```bash
git clone https://github.com/your-name/promptversus.git
cd promptversus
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

- [ ] **Prompt A/B comparison** — run two prompts on the same question side by side and see the score delta.
- [ ] **Stability check** — run one prompt several times and measure score variance.
- [ ] **Auto-optimization loop** — batch-score a prompt, feed the answers and per-dimension deductions to an optimizer model, generate an improved prompt, iterate, and return the best-scoring version (with hard cost caps and live spend display). This is the flagship direction.
- [ ] Cross-model arena — send one prompt to multiple models and compare.
- [ ] RAG evaluation, Agent evaluation, and regression testing (community contributions welcome).
- [ ] Bilingual built-in sample data; provider-level RPM/TPM rate limiting; one-click Vercel deploy + hosted demo.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request. In short: open an issue to discuss non-trivial changes, keep PRs focused, add tests for new behavior, and make sure `npm test` and `npm run build` pass.

## License

[MIT](./LICENSE) © PromptVersus contributors
