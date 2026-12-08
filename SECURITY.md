# Security

## Reporting a vulnerability

Open a private security advisory on this repository (Security tab, "Report a vulnerability"). This is
a hackathon project with no SLA, but reports are welcome.

## Threat model

| Threat                                                            | Mitigation                                                                                                                                                                                                              | Where                                                                                |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| API keys or service-account keys leak                             | Read only from `process.env` inside server code, never `NEXT_PUBLIC_`; `.env*` is git-ignored; `.env.example` holds empty placeholders                                                                                  | `src/lib/server/gemini.ts`, `src/lib/server/firestore-store.ts`, `.gitignore`        |
| Personal data of students                                         | No name, phone or roll number is asked or stored; a report gets a random case number; location is a named campus zone, not GPS                                                                                          | `src/lib/campus/types.ts`, `src/app/api/report/route.ts`                             |
| Dog photos kept or leaked                                         | Shrunk in the browser to 512 px, sent for one Gemini call, never stored; only the features are kept                                                                                                                     | `src/components/campus/dog-photo.tsx`, `src/app/api/describe-dog/route.ts`           |
| Prompt injection in report text                                   | Text is wrapped in `<user_report>` tags and copies of those tags inside it are stripped; the system prompt marks it as untrusted data; the model can only call two allow-listed tools with Zod-validated arguments      | `src/lib/server/saavdhan-agent.ts`, `src/lib/server/agent.ts`                        |
| Prompt injection inside a photo                                   | The vision prompt tells the model to ignore text in the image; output is a closed enum schema, so it cannot carry instructions                                                                                          | `src/app/api/describe-dog/route.ts`                                                  |
| Unsafe medical advice from the model                              | Category and dates come only from rule code; explanations that call a needed vaccine unnecessary (English, Hindi, Marathi) or contain dates are replaced with rule-based steps                                          | `src/lib/saavdhan/guidance.ts`, `src/app/api/report/route.ts`                        |
| Malformed or malicious model output                               | JSON-schema-constrained output, validated again with Zod; no `eval` or dynamic code                                                                                                                                     | `src/lib/server/gemini.ts`                                                           |
| Unauthorised changes to the log                                   | Officer actions need `OFFICER_PIN` in a header, compared in constant time (SHA-256 + `timingSafeEqual`); with no PIN configured every action is refused                                                                 | `src/app/api/officer/route.ts`                                                       |
| PIN guessing, abuse, cost exhaustion                              | Per-IP rate limit on every data route (20 a minute; 120 for the read-only dashboard that polls every 5 s), applied before the PIN check                                                                                 | `src/lib/server/rate-limit.ts`                                                       |
| Oversized or malformed requests                                   | 32 KB body cap (400 KB for photos); strict Zod schemas reject unknown fields; base64 and MIME allow-list for photos                                                                                                     | `src/lib/server/http.ts`, `src/lib/campus/contracts.ts`, `src/lib/campus/actions.ts` |
| Direct database access                                            | Firestore stays in locked production mode; only the server's service account reads or writes                                                                                                                            | Firebase console rules                                                               |
| Other websites posting to the API (CSRF-style abuse, quota theft) | Every POST route rejects a browser request whose `Origin` names another host with 403, before any model call or write (`isCrossOrigin` in `src/lib/server/http.ts`, tested in `http.test.ts` and the report route test) |
| Browser attacks (XSS, clickjacking, sniffing)                     | CSP, HSTS (preload), Cross-Origin-Opener-Policy, X-Content-Type-Options, X-Frame-Options, Referrer-Policy and Permissions-Policy (`src/lib/security-headers.ts`, tested); no `dangerouslySetInnerHTML`                  |
| Information leaks through errors                                  | Clients get generic error codes only; server logs record the error name, never the request body or key                                                                                                                  | `src/lib/server/http.ts`, `src/app/api/*/route.ts`                                   |

## Known limitations

- Rate limits are kept in memory per server instance, so on serverless hosting they are approximate.
- One shared officer PIN per campus; a production rollout would use the college's single sign-on.

## Dependencies

CI runs `npm audit --omit=dev --audit-level=high` on every push (currently 0 vulnerabilities), and
Dependabot (`.github/dependabot.yml`) opens weekly update PRs for npm packages and GitHub Actions.
