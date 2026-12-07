# AGENTS.md

Operational notes for AI coding and review agents. Project overview, architecture and security model are in [README.md](README.md) and [SECURITY.md](SECURITY.md).

## Commands

- Install: `npm ci`
- Dev server: `npm run dev`
- Full check (run before every commit): `npm run check`

## Layout

- `src/lib/server/`: server-only. `gemini.ts` (client, retry, fallback model), `agent.ts` (function-calling agent), `http.ts`, `rate-limit.ts`, `cache.ts`.
- `src/lib/security-headers.ts`: CSP and security headers, applied in `next.config.ts`.
- `src/lib/site.ts`: project name and copy.
- `src/app/api/*`: route handlers, the only code that calls Gemini.
- `src/components/ui/`: shadcn/ui output, do not hand-edit.
- `scripts/smoke.mjs`: end-to-end smoke test, run against the container in CI.

## Rules

- TypeScript strict. No `any`, no `@ts-ignore`, no `eval` / `new Function`.
- Model output is untrusted input: validate with Zod, and only map it onto allow-listed operations.
- `GEMINI_API_KEY` is read from `process.env` on the server at request time. Never prefix with `NEXT_PUBLIC_`, never commit it. `npm run build` must pass without any secrets.
- Raw user data stays in the browser. Send the model only column profiles, masked samples and computed aggregates.
- Add or update a test for every behavior change. Keep commits small, with conventional messages (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- Do not add dependencies without a reason stated in the commit message.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
