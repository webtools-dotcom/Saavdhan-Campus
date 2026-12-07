<!-- TEMPLATE: replace every [BRACKET]. Delete any line that is not true of the code. Numbers only from real measurements. -->
<div align="center">

# [Name]

**[One line: who it helps and the measurable result.]**

[**Live demo**]([URL]) · [Demo video]([URL])

[![CI](https://github.com/[USER]/[REPO]/actions/workflows/ci.yml/badge.svg)](https://github.com/[USER]/[REPO]/actions/workflows/ci.yml)

Built for **[Event]** · Vertical: **[Vertical]**

</div>

![[Describe the main screen for readers who cannot see images]](docs/screenshots/hero.png)

## The problem

[A specific person, a specific place, a specific cost. Cite real numbers with sources.]

## The idea: the model decides, the code computes

|             | Gemini does               | Our code does              |
| ----------- | ------------------------- | -------------------------- |
| **Sees**    | [what the model receives] | [what stays with the user] |
| **Decides** | [what the model chooses]  | [what is computed]         |

## How it works

```mermaid
flowchart LR
  U[User input] --> A[/api/...: Gemini agent/]
  A <-- function calling --> T[Pure, tested tools]
  T --> R[Result + evidence]
```

| Step | Where             | What happens |
| ---- | ----------------- | ------------ |
| [1]  | [`file`](src/...) | [...]        |

## Measured results

| Metric                       | Result                     | How measured       |
| ---------------------------- | -------------------------- | ------------------ |
| Tests                        | [N] passing, [X]% coverage | `npm run coverage` |
| [Latency / tokens / payload] | [value]                    | [method]           |

## Evaluation criteria → evidence

| Criterion         | What we did                                                                                                                      | Where                                                              |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Code quality      | Strict TypeScript (`noUncheckedIndexedAccess`), type-aware ESLint, Prettier, `knip` dead-code gate, small single-purpose modules | [`eslint.config.mjs`](eslint.config.mjs), [`knip.json`](knip.json) |
| Security          | Server-only key, Zod on every input and tool call, rate limit, body cap, CSP + HSTS + framing headers, generic errors            | [`SECURITY.md`](SECURITY.md)                                       |
| Efficiency        | [cache, bounded agent turns, token accounting]                                                                                   | [`src/lib/server/`](src/lib/server)                                |
| Testing           | [N] tests, coverage floors enforced in CI, scripted fake Gemini, axe accessibility tests, container smoke test                   | [`.github/workflows/ci.yml`](.github/workflows/ci.yml)             |
| Accessibility     | Skip link, landmarks, labelled controls, `aria-live`, keyboard operable, reduced motion, axe-checked                             | [tests]                                                            |
| Problem alignment | [one line]                                                                                                                       | [link]                                                             |

## Google technology used

- **Gemini API** (`@google/genai`): function-calling agent with Zod-validated tools, structured JSON output, fallback model, token accounting.
- **Google Cloud Run**: production container (`Dockerfile`), built and smoke-tested in CI.
- [Anything else actually used. Do not list unused services.]

## Assumptions and limits

- [...]

## Run locally

```bash
npm install
cp .env.example .env.local   # add GEMINI_API_KEY
npm run dev
```

`npm run check` runs every CI gate locally.

## Built with, and disclosure

Next.js, Tailwind CSS, shadcn/ui, Zod, `@google/genai`, Vitest. The repo started from the author's personal
hackathon starter kit (tooling, security middleware and a generic Gemini agent loop, no app logic), committed
as the first commit. Development was AI-assisted (Claude Code); every change was reviewed and tested.

## License

[MIT](LICENSE)
