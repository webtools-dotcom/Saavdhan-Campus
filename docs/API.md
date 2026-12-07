# API reference

All routes are JSON, rate-limited per IP and validated with strict Zod schemas (unknown fields are
rejected). Errors are always `{ "error": "<code>" }` with no detail:

| Status | Code                                |
| ------ | ----------------------------------- |
| 400    | `invalid_request`                   |
| 401    | `unauthorized`                      |
| 413    | `payload_too_large`                 |
| 429    | `rate_limited` (with `Retry-After`) |
| 500    | `internal_error`                    |
| 503    | `model_unavailable`                 |

Shared enums:

- `zone`: `main_gate`, `parking`, `admin_block`, `academic_a`, `academic_b`, `library`, `canteen`,
  `sports_ground`, `boys_hostel`, `girls_hostel`
- `reporter`: `student`, `staff`, `visitor`, `security`
- `dog` (a `DogDescriptor`): `colours` (1–3 of `black`, `brown`, `tan`, `white`, `grey`, `cream`),
  `pattern` (`solid`, `patches`, `spotted`, `brindle`, `unknown`), `size` (`small`, `medium`,
  `large`, `unknown`), `earNotch` (`notched`, `not_notched`, `unknown`), `collar` (`yes`, `no`,
  `unknown`)

Source of truth: `src/lib/campus/contracts.ts`, `src/lib/campus/actions.ts`,
`src/lib/dogs/descriptor.ts`, `src/lib/rabies/exposure.ts`.

## `GET /api/health`

Liveness probe. Returns `{ "ok": true }`.

## `POST /api/report`

Body cap 32 KB, 20 requests a minute per IP. Two modes:

```json
{
  "mode": "text",
  "text": "Dog near the canteen bit my ankle, it bled",
  "zone": "canteen",
  "reporter": "student",
  "dog": null
}
```

- `text`: 5–1200 characters, English, Hindi or Marathi. Read by the Gemini agent.
- `campus` (optional, both modes): `"nmiet"` files the report on the NMIET live pilot instead of
  the demo campus. Same-dog matching only compares reports from the same campus.
- `dog` (optional): from `/api/describe-dog`; overrides what the text says about the dog.
- 503 `model_unavailable` if Gemini fails; the page then offers the form below.

```json
{
  "mode": "form",
  "kind": "bite",
  "zone": "canteen",
  "reporter": "staff",
  "exposure": {
    "animal": "dog",
    "contacts": ["bite_through_skin"],
    "previouslyVaccinated": false,
    "immunocompromised": false
  },
  "dog": null
}
```

- `kind`: `bite`, `aggressive` or `sighting`. A bite needs `exposure`; other kinds must send `null`.
- `contacts`: 1–8 of `touch_or_feed`, `lick_intact_skin`, `nibble_uncovered_skin`,
  `scratch_no_blood`, `scratch_bleeding`, `bite_through_skin`, `lick_broken_skin`,
  `saliva_on_mucosa`.
- `animal`: `dog`, `cat`, `monkey`, `wild`, `rodent_domestic`, `other`.
- No model call. Used offline and as the fallback when Gemini is unavailable.

Response (`ReportResponse`): `caseRef`, `kind`, `zone`, `reportedAt`, `care` (exposure category and
dose schedule, or `null`), `explanation` (`source` `gemini` or `rules`, `language`, `summary`,
`nextSteps`), `sameDogReports`, and `agent` (model, turns, latency, tokens, tool steps) or `null`.

## `POST /api/describe-dog`

Body cap 400 KB. `{ "mimeType": "image/jpeg" | "image/png" | "image/webp", "data": "<base64>" }`.
Gemini vision returns `{ "dog": DogDescriptor | null, "model": "...", "latencyMs": 0 }`; `dog` is
`null` when no dog is visible. The image is not stored. 503 if Gemini fails.

## `GET /api/campus`

`?campus=nmiet` returns the NMIET live pilot built only from real reports filed with
`campus: "nmiet"`. `?campus=nmiet&sample=1` returns the demo sample data instead, which the page labels as
sample data on screen. Without a campus parameter, pilot reports are left out.

The officer dashboard: `now`, `config`, `score` (0–100), `checks` (eight compliance checks), `zones`,
`repeatDogs`, `adherence`, `lastInspection`, `logbook`. 120 requests a minute per IP, because the
dashboard polls every 5 s and a campus Wi-Fi shares one IP.

## `POST /api/officer`

Header `x-officer-pin` must match `OFFICER_PIN` (constant-time compare). With no PIN configured every
call is 401. The rate limit runs before the PIN check. Body is one of:

| `action`              | Fields                                                            | Effect                                           |
| --------------------- | ----------------------------------------------------------------- | ------------------------------------------------ |
| `notify_municipality` | `incidentId`                                                      | Marks the bite as reported to the municipality   |
| `dose_taken`          | `incidentId`, `visit` (1–5)                                       | Marks a vaccine visit as taken                   |
| `dog_outcome`         | `incidentIds` (1–20), `outcome` (`moved_to_shelter`, `not_found`) | Records what happened to a dog                   |
| `close`               | `incidentId`                                                      | Closes a case                                    |
| `log_inspection`      | `issuesFound` (0–100), `zonesChecked` (optional)                  | Logs today's campus inspection                   |
| `reset_demo`          | none                                                              | Deletes all stored records, demo and NMIET pilot |

Returns the updated dashboard (same shape as `GET /api/campus`). 400 if the action does not apply to
that incident.
