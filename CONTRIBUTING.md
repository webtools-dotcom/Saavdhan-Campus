# Contributing

## Setup

```bash
npm install
cp .env.example .env.local   # add GEMINI_API_KEY; Firebase and OFFICER_PIN are optional
npm run dev
```

Without Firebase variables the app uses an in-memory store. Without `OFFICER_PIN` officer actions
are refused.

## Before you push

```bash
npm run check
```

This runs ESLint (type-aware), `tsc --noEmit`, `knip` (unused files and exports), Vitest with
coverage floors, and `next build`. CI runs the same and also builds and smoke-tests the Docker image.

## Rules

- **The model understands, the code decides.** Gemini only extracts facts and writes text. Any
  category, date, count or score must come from a pure function in `src/lib/` with a test.
- Every API route: rate limit, body size cap, strict Zod schema, generic error codes. Never log
  request bodies, prompts or model output.
- No `any`, `@ts-ignore`, `eval` or `dangerouslySetInnerHTML`.
- Do not export anything except handlers from `src/app/api/*/route.ts`; Next.js rejects it.
- Keep modules small and single-purpose. Format with `npm run format`.
- See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/API.md](docs/API.md).
