<div align="center">

# Saavdhan Campus

**The dog-bite safety desk every Indian college now has to run.**
A student reports a bite in Marathi, Hindi or English and gets first aid, a vaccine plan and a case
number in seconds. The college's nodal officer sees it live, spots the repeat dog, chases missed
doses and proves compliance with the Supreme Court and UGC directions.

[**Live app**](https://saavdhan-campus-abc.vercel.app) ·
[Officer dashboard](https://saavdhan-campus-abc.vercel.app/officer)

[![CI](https://github.com/webtools-dotcom/Saavdhan-Campus/actions/workflows/ci.yml/badge.svg)](https://github.com/webtools-dotcom/Saavdhan-Campus/actions/workflows/ci.yml)

Built for **Prompt War, Hack2skill × NMIET Pune** · Challenge: _Campus & Industries, Build Smarter
Ecosystems_ · Vertical: **Campus**

</div>

![Nodal officer desk: compliance score, bites, missed doses and repeat dogs; an "Act first" alert; a site plan of the campus with report heat per building and the repeat dog's route between the girls' hostel and the canteen; and the Supreme Court and UGC checklist](docs/screenshots/officer-dashboard.png)

## The problem

On 7 November 2025 the Supreme Court ordered stray dogs removed from educational institutions and
asked them to prevent bites ([order, 2025 INSC 1357, para 25](https://api.sci.gov.in/supremecourt/2025/41706/41706_2025_3_301_65687_FinalOrder_07-Nov-2025.pdf)).
In December 2025 the UGC told every college to act on it: name a nodal officer and display them at the
gate, inspect the campus every quarter, keep a logbook, run a reporting system, hold awareness
sessions and keep the clinic ready with anti-rabies vaccine. Pune universities called it "really
difficult" to implement ([Indian Express, 1 Jan 2026](https://indianexpress.com/article/cities/pune/ugc-orders-dog-free-campus-sc-warning-pune-universities-10449710/)).

Today this runs on WhatsApp and paper registers, and three things go wrong:

1. **Victims under-treat.** Nationally, 20.5% of people bitten got no vaccine at all and 49.1% of those
   who started did not finish the course; about 5,726 people die of rabies in India every year
   ([ICMR-NIE, The Lancet Infectious Diseases, 2025](https://www.thelancet.com/journals/laninf/article/PIIS1473-3099%2824%2900490-0/abstract)).
   In Daund, Pune, a man bitten in November 2025 got his first dose but nobody could confirm he
   finished; he died of rabies in February 2026 ([Hindustan Times, 7 Feb 2026](https://www.hindustantimes.com/cities/pune-news/man-dies-of-rabies-despite-vaccination-three-months-after-stray-dog-bite-101770402867273.html)).
2. **Nobody can tell which dog it was.** After a child was mauled in Wagholi, Pune, municipal teams
   "failed to locate the attacking dogs as the family could not identify them"
   ([Hindustan Times, 5 Jul 2026](https://www.hindustantimes.com/cities/pune-news/6yearold-mauled-by-stray-dogs-in-wagholi-another-teen-also-attacked-101783188754846.html)).
   The same dog bites again because every report starts from zero.
3. **The college cannot prove compliance.** The directions have deadlines (24-hour municipal
   reporting, quarterly inspections), but a register does not tell the officer what is overdue.

Pune recorded 30,613 dog bites in 2025 ([Hindustan Times, 10 Aug 2026, PMC data](https://www.hindustantimes.com/cities/pune-news/seven-stray-dogs-maul-5-year-old-girl-in-pune-101786382908784.html)).
Campuses are not spared: five people were bitten in one day at Maharaja's College, Kochi
([Times of India](https://timesofindia.indiatimes.com/city/kochi/stray-dog-bites-five-at-maharajas-college/articleshow/122211779.cms)),
and two students were hospitalised in Bengaluru ([Deccan Herald](https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-two-college-students-bitten-by-stray-dogs-while-on-morning-walk-hospitalised-3677674)).

## Target audience

- **Students, staff, security guards and visitors** who are bitten, chased or see a dog on campus.
  No login, no name, no phone number.
- **The college's nodal officer** (often the Physical Director or a dean) who must run the UGC
  workflow and answer to the Registrar and the municipality.

## The solution

| For the student                                                           | For the nodal officer                                                            |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Write what happened in Marathi, Hindi or English, or tap answers offline  | Live dashboard that refreshes every 5 seconds                                    |
| A 15-minute wound-wash timer, shown first                                 | Campus map with zones sized by risk and each repeat dog's reports joined up      |
| Exposure category (I, II, III) and dated vaccine visits                   | **"Act first" alert** when a dog that bit is still on campus                     |
| Immunoglobulin deadline, calendar reminders (`.ics`) and helplines        | Missed and due vaccine doses by case number, not by name                         |
| A case number to show at the clinic, and a warning if the dog has history | Logbook with the 24-hour municipal reporting status of every case                |
| Optional dog photo: Gemini describes it so the same dog is linked later   | **Compliance score** from 8 checks, each citing its legal or medical basis       |
|                                                                           | PIN-protected actions: notified, dose taken, moved to shelter, inspection, reset |

![Result of a Marathi bite report: the 15-minute wash timer, case number, category III, four dated vaccine visits, immunoglobulin deadline, a warning that this dog has 5 earlier reports, and next steps in Marathi](docs/screenshots/bite-result.png)

## Live pilot: NMIET, Talegaon Dabhade

The officer desk has a second tab with a satellite map of the real NMIET campus (Esri World
Imagery). Zones such as the library, canteen, hostel and main gate are pinned on the real buildings
(`src/lib/campus/nmiet.ts`). Anyone can report from `/?campus=nmiet`, and the report appears on
the map within 5 seconds, with heat over the building, a pulsing pin and, for a repeat dog, its
route between buildings.

The pilot shows **only real reports** and starts empty. A "Sample data" switch overlays the demo
sample incidents to show what the map looks like in use; the page then says in an amber banner
that these are not real NMIET incidents. Pilot reports never appear on the demo campus and the
other way round.

## Approach and logic: the model understands, the code decides

Medical advice must never depend on a language model's guess. So Gemini does what it is good at
(understanding messy multilingual text and photos) and deterministic, tested code does everything
that has a right answer.

| Step                                                                   | Who                                                | Where                                                                                        |
| ---------------------------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Classify the report (bite, aggressive dog, sighting) and extract facts | Gemini, by calling a tool                          | `record_report` in [`saavdhan-agent.ts`](src/lib/server/saavdhan-agent.ts)                   |
| Validate those facts; send errors back so the model corrects itself    | Code (Zod)                                         | [`agent.ts`](src/lib/server/agent.ts)                                                        |
| Exposure category and immunoglobulin need                              | Code, NRCP 2019 rules                              | [`exposure.ts`](src/lib/rabies/exposure.ts)                                                  |
| Vaccine dates (intradermal 0, 3, 7, 28; re-exposure 0, 3)              | Code                                               | [`schedule.ts`](src/lib/rabies/schedule.ts)                                                  |
| "Is this the same dog?"                                                | Code: weighted similarity + distance + time window | [`descriptor.ts`](src/lib/dogs/descriptor.ts), [`match.ts`](src/lib/dogs/match.ts)           |
| Explain it all in the reporter's language                              | Gemini, finish tool `submit_explanation`           | [`saavdhan-agent.ts`](src/lib/server/saavdhan-agent.ts)                                      |
| Reject explanations that contradict the rules                          | Code                                               | `isSafeExplanation` in [`guidance.ts`](src/lib/saavdhan/guidance.ts)                         |
| Compliance score, repeat dogs, dose adherence                          | Code, pure functions                               | [`compliance.ts`](src/lib/campus/compliance.ts), [`activity.ts`](src/lib/campus/activity.ts) |

**Context-aware behaviour, concretely:**

- The agent is told how many earlier campus reports match the dog, so a bite from a known dog gets a
  more urgent explanation ("this dog has 5 earlier reports").
- A dog with a notched ear (sterilised under the ABC programme) can never be linked to an un-notched
  one. Unknown features count as half a match, never a full one, so vague reports do not create false
  links.
- A previously vaccinated student gets the 2-dose re-exposure schedule with no immunoglobulin.
  Monkeys and wild animals are always category III; the 10-day observation rule applies only to dogs
  and cats.
- If Gemini is unreachable, the API answers `503 model_unavailable` and the page switches to a tap
  form that runs the same rules. A bite is never left without advice.
- Repeat dogs are clustered with union-find over reports within 200 m and 30 days at similarity 0.7
  or more, so a chain of reports (canteen → girls' hostel → canteen) becomes one dog.

### Safety guards on the model

- Gemini runs server-side only, with JSON-schema-constrained output validated again with Zod.
- The agent can call only two allow-listed tools; unknown tools and invalid arguments are refused.
  Turns (4) and total time (45 s) are capped. There is no `eval` anywhere.
- User text is wrapped in `<user_report>` tags, and copies of those tags inside the text are stripped
  so a report cannot close the block early. The photo prompt tells the model to ignore text in the
  image.
- An explanation that says a needed vaccine is unnecessary (in English, Hindi or Marathi), or that
  writes its own dates, is replaced with rule-based steps.

## How it works

```mermaid
flowchart LR
  S[Student phone] -- text, tap form or photo --> R[api/report and api/describe-dog]
  R -- tool calls --> G[Gemini]
  G -- facts via record_report --> R
  R -- care plan, dates, same-dog count from rules --> F[(Firestore: incidents, inspections)]
  F --> C[api/campus]
  C -- every 5 s --> O[Officer dashboard]
  O -- PIN and action --> A[api/officer]
  A --> F
```

1. The student picks the campus zone, writes what happened and optionally adds a photo of the dog.
   The browser shrinks the photo to 512 px; Gemini returns only its features (colours, pattern, size,
   ear notch, collar). **The photo is never stored.**
2. `/api/report` runs the Gemini agent. Its facts go through the rules engine, which produces the
   category, dated visits and the same-dog count. Gemini then explains the result in the student's
   language. The incident is saved with a random case number; no name or phone number exists anywhere.
3. `/api/campus` computes the whole dashboard in one pure pass (`buildDashboard`), so the score is
   always derived from the log and can never drift from it.
4. The officer unlocks actions with a PIN. Logging an inspection, a dose or a dog moved to a shelter
   changes the log, and the score, map and alerts update at once. In the demo, logging an inspection
   moves the score from 50% to 63%, and moving the repeat dog to a shelter moves it to 75%.

![Report form with a dog photo attached: Gemini sees white and brown, patches, ear not notched; the note says the photo is not stored](docs/screenshots/dog-photo.png)

## Measured results

Measured on 7 Dec 2026 against the live Vercel deployment and a local production build, with the
`gemini-3.5-flash-lite` model.

| What                                           | Result                                                                                                    |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Hindi text report on the live site, end to end | 201 in 4.6 s, classified as a sighting, explained in Hindi                                                |
| Marathi bite report through the agent          | 2 turns, 3.2 s, 2,266 input tokens, category III, linked to 5 earlier reports                             |
| Photo description (a tan-and-white pariah dog) | 2.4 s to 5 s; colours and patches correct, ear not notched, size and collar left "unknown" as not visible |
| Dashboard read from Firestore on the live site | 0.27 s to 0.52 s over 3 requests, each showing the new report                                             |
| Automated tests                                | 109 passing; coverage 98% of lines and 87% of branches                                                    |
| Accessibility                                  | 0 axe-core violations on both pages, checked by the test suite                                            |

## Technology stack

| Layer      | Used                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| AI         | **Google Gemini** via `@google/genai`: function calling (agent with tools), JSON-schema output, vision (photo to features), fallback model |
| Data       | **Google Cloud Firestore** via `firebase-admin`, server-side only; in-memory fallback when not configured                                  |
| Container  | **Google Cloud Run** ready: `Dockerfile` (Next.js standalone) and `/api/health`, smoke-tested in CI                                        |
| App        | Next.js 16 App Router, React 19, TypeScript strict with `noUncheckedIndexedAccess`, `verbatimModuleSyntax`                                 |
| UI         | Tailwind CSS v4, shadcn/ui, lucide-react, next-themes (light and dark)                                                                     |
| Validation | Zod 4 on every request body and every model output                                                                                         |
| Quality    | Vitest, Testing Library, axe-core, type-aware typescript-eslint, Prettier, knip, coverage floors                                           |
| Hosting    | Vercel, deploying on every push to `main`                                                                                                  |

## Project structure

```
src/
  app/
    page.tsx                 student reporting page
    officer/page.tsx         nodal officer dashboard
    api/report/              text (Gemini agent) or tap-form report
    api/describe-dog/        Gemini vision: photo to dog features
    api/campus/              dashboard data
    api/officer/             PIN-protected officer actions
    api/health/              liveness probe
  lib/
    rabies/                  NRCP 2019 exposure categories and vaccine schedules
    dogs/                    dog descriptors, similarity, repeat-dog clustering
    saavdhan/                care plans, safety checks on explanations, .ics reminders
    campus/                  zones, incidents, compliance checks, dashboard, officer actions,
                             NMIET pilot zones and map projection (nmiet.ts)
    server/                  Gemini client and agent loop, Firestore store, rate limit, HTTP helpers
  components/campus/         report panel, result card, site-plan map, KPI strip, logbook, adherence,
                             compliance, NMIET pilot (satellite-map, nmiet-pilot, officer-tabs)
```

## Run it locally

```bash
npm install
cp .env.example .env.local   # add GEMINI_API_KEY; everything else is optional
npm run dev                  # http://localhost:3000 and /officer
npm test                     # unit, API and accessibility tests
npm run check                # lint, types, dead code, coverage floors and production build
```

Without a Gemini key the app still works: reports fall back to the tap form. Without Firestore
variables it keeps the log in server memory.

## Deployment

**Vercel.** Import the repository and set these environment variables:

| Variable                                                               | Needed      | Purpose                                                  |
| ---------------------------------------------------------------------- | ----------- | -------------------------------------------------------- |
| `GEMINI_API_KEY`                                                       | Yes         | Gemini access, server-side only                          |
| `GEMINI_MODEL`                                                         | No          | Defaults to `gemini-3.5-flash-lite`                      |
| `GEMINI_FALLBACK_MODEL`                                                | No          | Tried when the main model is overloaded                  |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Recommended | Firestore, so all phones and the dashboard share one log |
| `OFFICER_PIN`                                                          | For actions | Without it, officer actions are disabled                 |

Firestore can stay in locked production mode: only the server, using the service-account key, reads
or writes it.

**Cloud Run.** `gcloud run deploy --source .` with the same variables, or locally
`docker build -t saavdhan . && docker run -p 8080:8080 --env-file .env.local saavdhan`. CI builds the
image and checks `/api/health` on every push.

## Assumptions and limitations

- **The campus is fictional.** "Demo Institute of Technology", its zones and its 16 incidents are
  sample data whose dates are always relative to today. A real college would replace the zone list
  and the config in [`src/lib/campus`](src/lib/campus).
- **Zone-level location, not GPS.** Reports are placed at the centre of a named zone, which is enough
  to link reports on one campus and avoids collecting precise location.
- **Dog matching is a signal, not proof.** Street dogs look alike; the app says "may already have N
  earlier reports" and leaves the decision to the officer. A photo makes the match stronger.
- **First aid and guidance, not a diagnosis.** Categories and schedules follow India's National
  Guidelines for Rabies Prophylaxis (NRCP, 2019), and the student is always sent to a clinic.
- **One shared officer PIN, no user accounts.** Fine for one nodal officer per campus; a real rollout
  would use the college's sign-in. The PIN is checked in constant time and rate-limited per IP.
- **Rate limits are per server instance** (in memory), so they are approximate on serverless hosting.
- **Officer edits are last-write-wins**, which is fine for one officer and noted in the code.

## Security and privacy

No names or phone numbers are collected, and dog photos are discarded after one call. Secrets live
only in environment variables. Every data route is size-capped, rate-limited and validated with Zod.
Security headers include a strict CSP and HSTS, and clients only ever see generic error codes. The
full threat model is in [SECURITY.md](SECURITY.md).

## More documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): layers, the report flow end to end, design decisions
  and their limits
- [docs/API.md](docs/API.md): every route, request and response shape, and error code
- [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md)

## Build log

The project is built on my own Next.js starter kit (security headers, Gemini client, rate limiting,
CI). The rabies rules and dog-matching engine were prototyped before the event; the campus product
(compliance engine, officer dashboard and actions, Firestore, photo matching) was built for this
challenge.

## License

MIT, see [LICENSE](LICENSE).
