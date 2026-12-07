# Architecture

One rule shapes the whole codebase: **the model understands, the code decides.** Gemini reads messy
input (free text in English, Hindi or Marathi, and dog photos). Every category, date, count and
score a person sees comes from a pure, unit-tested function.

## Layers

| Layer          | Folder                                 | Knows about                                                           |
| -------------- | -------------------------------------- | --------------------------------------------------------------------- |
| Pages          | `src/app/`                             | Two pages: student report (`/`) and officer dashboard (`/officer`)    |
| API routes     | `src/app/api/*/route.ts`               | HTTP only: rate limit, size cap, Zod, call the engine, generic errors |
| Server helpers | `src/lib/server/`                      | Gemini client, agent loop, store (Firestore or memory), rate limit    |
| Rules engine   | `src/lib/rabies/`, `src/lib/saavdhan/` | NRCP 2019 exposure category and vaccine schedule, safe guidance text  |
| Dog matching   | `src/lib/dogs/`                        | Descriptor similarity, distance, linking repeat dogs                  |
| Campus engine  | `src/lib/campus/`                      | Zones, incidents, officer actions, compliance checks, dashboard view  |
| UI             | `src/components/campus/`               | Presentational components; no business rules                          |

Pure code (`rabies`, `saavdhan`, `dogs`, `campus`) never imports from `server` or calls the network,
so it is tested directly with plain inputs.

## A student report, end to end

1. `report-panel.tsx` sends `POST /api/report` with the text, zone and reporter. If a photo was added,
   `/api/describe-dog` has already turned it into a `DogDescriptor`; the photo itself is dropped.
2. The route checks the rate limit, the body size and the strict Zod schema.
3. `saavdhan-agent.ts` runs the Gemini agent (`agent.ts`). The model can call only two tools:
   - `record_report`: structured facts (kind, animal, contact types, dog features). Arguments are
     Zod-validated; bad ones go back to the model to fix, within a fixed turn budget.
   - `submit_explanation`: a short, plain-language explanation in the reporter's language.
4. Rule code takes over: `rabies/exposure.ts` picks the WHO/NRCP category, `rabies/schedule.ts`
   builds the dose dates (day 0 is the India calendar day), `dogs/match.ts` counts earlier reports of
   the same dog.
5. `isSafeExplanation` rejects model text that contains dates or calls a needed vaccine unnecessary;
   rule-based steps replace it.
6. The incident is stored with a unique case number. If Gemini is down or returns bad output, the
   route answers 503 and the page switches to the offline form, which runs the same rules with no
   model call, so a report is never lost.

## The officer dashboard

`GET /api/campus` returns `buildDashboard(records, now)`: zone activity, repeat-dog clusters, dose
adherence, the logbook and eight compliance checks with a 0–100 score. The page polls every 5 s.
Officer actions (`POST /api/officer`, PIN in a header) change records and return the new dashboard,
so the score moves the moment an officer acts.

## Storage

`getStore()` uses Firestore when service-account variables are set, otherwise an in-memory store.
Each record is one document. Reads merge stored records over a demo campus generated relative to
today, so the demo never goes stale. NMIET pilot reports carry `campus: "nmiet"` and are kept
apart by `stateFor()` in `src/lib/campus/nmiet.ts`. `reset_demo` deletes all stored records.

## Decisions and their limits

| Decision                         | Why                                      | Limit                                     |
| -------------------------------- | ---------------------------------------- | ----------------------------------------- |
| Rules in code, not in the prompt | Medical dates must be exact and testable | New guideline versions need a code change |
| In-memory rate limit             | No extra service for a hackathon         | Approximate on serverless (per instance)  |
| Last-write-wins updates          | Few officers, rare conflicts             | A busy campus would need transactions     |
| Random case numbers with retry   | No counter document to contend on        | Fine far below 9,000 cases                |
| One shared officer PIN           | No auth service                          | Production would use the college's SSO    |
