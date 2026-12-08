# CLAUDE.md

Saavdhan Campus: a dog-bite safety desk for Indian colleges (student reports + nodal officer dashboard),
built on a generic starter kit. An AI agent reviews the repo on
Code Quality, Security, Efficiency, Testing, Accessibility and Problem Alignment; human judges pick the
winner from a pitch. Everything claimed in docs must be true and verifiable in code.

## Stack

Next.js 16 (App Router, TypeScript strict + `noUncheckedIndexedAccess` + `verbatimModuleSyntax`), Tailwind v4, shadcn/ui
(`src/components/ui`, generated, do not hand-edit), Zod 4, `@google/genai`, Vitest + Testing Library + axe.
Deploy: Vercel from `main`; Cloud Run via `Dockerfile`.

## Architecture rules

- **The model decides, code computes.** Gemini only extracts, chooses tools and writes text. Every number,
  category, date or decision shown to a user comes from a pure, unit-tested function.
- Gemini is called only from `src/app/api/*` through `src/lib/server/gemini.ts` (single calls) or
  `src/lib/server/agent.ts` (function-calling agent). Tools are built with `defineTool`; arguments are
  Zod-validated; the loop ends only through the `finish` tool.
- Env (`GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`) is read at request time, never
  `NEXT_PUBLIC_`, never committed. `npm run build` must pass with no env.
- Every route: `checkRateLimit` → `readJsonBody` (size cap) → strict Zod schema → generic `jsonError`
  codes. Never log request bodies, prompts or model text.
- User text is untrusted data: wrap it in delimiters and say so in the system instruction.
- Every model failure has a deterministic fallback so the demo never breaks.

## Code rules

- Small single-purpose modules (aim < 200 lines). Pure logic in `src/lib/`, UI in `src/components/`.
- No `any`, `@ts-ignore`, `eval`, `dangerouslySetInnerHTML`, `console.log`.
- Every behaviour change ships with a test. UI screens get a Testing Library + axe test.
- Small conventional commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`), pushed every 15–20 minutes.

## Commands

`npm run check` runs everything CI runs: lint (type-aware), typecheck, knip, coverage floors, build.
`npm run format` before committing. `npm run smoke -- http://localhost:3000` against a running server.
