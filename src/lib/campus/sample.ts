/**
 * SYNTHETIC demo campus, built relative to `now` so it works on any date. Three planted repeat dogs
 * cover the campus so a plain "brown dog bit me" report finds earlier reports almost anywhere:
 * a brown-and-black dog between the canteen and the girls' hostel, a big brown dog around the gate,
 * parking and blocks, and a brown-and-white pup between the sports ground and the boys' hostel.
 * Add one late municipal report and one missed dose, and every dashboard panel has something to act
 * on. No real institution, person or record is represented.
 */
import { isoDate } from "./activity";
import type { DogDescriptor } from "@/lib/dogs/descriptor";
import type { ExposureFacts } from "@/lib/saavdhan/guidance";
import { buildCarePlan } from "@/lib/saavdhan/guidance";
import type { CampusIncident, CampusState, DogOutcome, ReportKind, Reporter } from "./types";
import type { ZoneId } from "./zones";

const DAY = 86_400_000;
const HOUR = 3_600_000;

const PLANTED_DOG: DogDescriptor = {
  colours: ["brown", "black"],
  pattern: "solid",
  size: "medium",
  earNotch: "not_notched",
  collar: "no",
};

/** Sterilised (notched ear), so it can never be linked with the un-notched planted dog. */
const GATE_DOG: DogDescriptor = {
  colours: ["brown"],
  pattern: "solid",
  size: "large",
  earNotch: "notched",
  collar: "no",
};

const HOSTEL_PUP: DogDescriptor = {
  colours: ["brown", "white"],
  pattern: "patches",
  size: "small",
  earNotch: "not_notched",
  collar: "no",
};

const OTHER_DOGS: DogDescriptor[] = [
  { colours: ["white"], pattern: "patches", size: "small", earNotch: "notched", collar: "no" },
  { colours: ["tan"], pattern: "solid", size: "large", earNotch: "notched", collar: "yes" },
  { colours: ["black"], pattern: "solid", size: "small", earNotch: "unknown", collar: "no" },
  {
    colours: ["cream", "white"],
    pattern: "spotted",
    size: "medium",
    earNotch: "notched",
    collar: "no",
  },
];

const BITE: ExposureFacts = {
  animal: "dog",
  contacts: ["bite_through_skin"],
  previouslyVaccinated: false,
  immunocompromised: false,
};

interface Spec {
  daysAgo: number;
  kind: ReportKind;
  zone: ZoneId;
  dog: DogDescriptor | null;
  reporter: Reporter;
  /** Hours after the report that the municipality was told; null = not yet. */
  notifiedAfterH: number | null;
  outcome?: DogOutcome;
  /** For bites: which dose visits were taken (1-based). */
  dosesTaken?: number[];
  facts?: ExposureFacts;
}

const SPECS: Spec[] = [
  // The planted repeat dog: canteen and girls' hostel, about 110 m apart.
  {
    daysAgo: 21,
    kind: "aggressive",
    zone: "canteen",
    dog: PLANTED_DOG,
    reporter: "staff",
    notifiedAfterH: 5,
  },
  {
    daysAgo: 14,
    kind: "bite",
    zone: "canteen",
    dog: PLANTED_DOG,
    reporter: "student",
    notifiedAfterH: 3,
    dosesTaken: [1, 2, 3],
  },
  {
    daysAgo: 9,
    kind: "aggressive",
    zone: "girls_hostel",
    dog: PLANTED_DOG,
    reporter: "security",
    notifiedAfterH: 8,
  },
  {
    daysAgo: 4,
    kind: "bite",
    zone: "girls_hostel",
    dog: PLANTED_DOG,
    reporter: "student",
    notifiedAfterH: 30,
    dosesTaken: [1],
  },
  {
    daysAgo: 2,
    kind: "sighting",
    zone: "canteen",
    dog: PLANTED_DOG,
    reporter: "student",
    notifiedAfterH: null,
  },
  // Background reports.
  {
    daysAgo: 52,
    kind: "bite",
    zone: "boys_hostel",
    dog: OTHER_DOGS[0] ?? null,
    reporter: "student",
    notifiedAfterH: 6,
    outcome: "moved_to_shelter",
    dosesTaken: [1, 2, 3, 4],
    facts: { ...BITE, contacts: ["scratch_no_blood"] },
  },
  {
    daysAgo: 35,
    kind: "bite",
    zone: "sports_ground",
    dog: null,
    reporter: "student",
    notifiedAfterH: 10,
    outcome: "not_found",
    dosesTaken: [1, 2, 3],
  },
  {
    daysAgo: 27,
    kind: "sighting",
    zone: "parking",
    dog: OTHER_DOGS[1] ?? null,
    reporter: "security",
    notifiedAfterH: null,
  },
  {
    daysAgo: 24,
    kind: "sighting",
    zone: "main_gate",
    dog: OTHER_DOGS[1] ?? null,
    reporter: "security",
    notifiedAfterH: null,
  },
  {
    daysAgo: 18,
    kind: "sighting",
    zone: "sports_ground",
    dog: OTHER_DOGS[2] ?? null,
    reporter: "student",
    notifiedAfterH: null,
  },
  {
    daysAgo: 16,
    kind: "aggressive",
    zone: "parking",
    dog: OTHER_DOGS[2] ?? null,
    reporter: "visitor",
    notifiedAfterH: 12,
    outcome: "moved_to_shelter",
  },
  {
    daysAgo: 12,
    kind: "sighting",
    zone: "library",
    dog: OTHER_DOGS[3] ?? null,
    reporter: "staff",
    notifiedAfterH: null,
  },
  {
    daysAgo: 11,
    kind: "sighting",
    zone: "boys_hostel",
    dog: null,
    reporter: "student",
    notifiedAfterH: null,
  },
  {
    daysAgo: 7,
    kind: "sighting",
    zone: "academic_b",
    dog: OTHER_DOGS[3] ?? null,
    reporter: "student",
    notifiedAfterH: null,
  },
  {
    daysAgo: 6,
    kind: "sighting",
    zone: "main_gate",
    dog: null,
    reporter: "security",
    notifiedAfterH: null,
  },
  {
    daysAgo: 3,
    kind: "sighting",
    zone: "academic_a",
    dog: OTHER_DOGS[0] ?? null,
    reporter: "staff",
    notifiedAfterH: null,
  },
  // Big brown dog: main gate, parking, admin block and academic block A.
  {
    daysAgo: 20,
    kind: "aggressive",
    zone: "main_gate",
    dog: GATE_DOG,
    reporter: "security",
    notifiedAfterH: 4,
  },
  {
    daysAgo: 13,
    kind: "bite",
    zone: "parking",
    dog: GATE_DOG,
    reporter: "staff",
    notifiedAfterH: 2,
    dosesTaken: [1, 2, 3],
  },
  {
    daysAgo: 8,
    kind: "sighting",
    zone: "admin_block",
    dog: GATE_DOG,
    reporter: "staff",
    notifiedAfterH: null,
  },
  {
    daysAgo: 5,
    kind: "aggressive",
    zone: "academic_a",
    dog: GATE_DOG,
    reporter: "student",
    notifiedAfterH: 6,
  },
  // Brown-and-white pup: sports ground and boys' hostel.
  {
    daysAgo: 17,
    kind: "sighting",
    zone: "sports_ground",
    dog: HOSTEL_PUP,
    reporter: "student",
    notifiedAfterH: null,
  },
  {
    daysAgo: 10,
    kind: "aggressive",
    zone: "sports_ground",
    dog: HOSTEL_PUP,
    reporter: "security",
    notifiedAfterH: 5,
  },
  {
    daysAgo: 6,
    kind: "bite",
    zone: "boys_hostel",
    dog: HOSTEL_PUP,
    reporter: "student",
    notifiedAfterH: 3,
    dosesTaken: [1, 2],
    facts: { ...BITE, contacts: ["scratch_bleeding"] },
  },
  {
    daysAgo: 1,
    kind: "sighting",
    zone: "sports_ground",
    dog: HOSTEL_PUP,
    reporter: "student",
    notifiedAfterH: null,
  },
];

function at(now: Date, msAgo: number): string {
  return new Date(now.getTime() - msAgo).toISOString();
}

export function demoState(now: Date): CampusState {
  const incidents: CampusIncident[] = SPECS.map((s, idx) => {
    // Reports land at 10:00 local-ish time on their day, so ages read naturally.
    const reportedMs = s.daysAgo * DAY + 2 * HOUR;
    const reportedAt = at(now, reportedMs);
    let care: CampusIncident["care"] = null;
    if (s.kind === "bite") {
      const plan = buildCarePlan(s.facts ?? BITE, isoDate(reportedAt));
      care = {
        ...plan,
        doses: (plan.schedule?.doses ?? []).map((d) => ({
          ...d,
          takenAt: s.dosesTaken?.includes(d.visit) ? `${d.date}T11:00:00.000Z` : null,
        })),
      };
    }
    return {
      id: `demo-${idx + 1}`,
      caseRef: `SV-${String(1040 + idx)}`,
      kind: s.kind,
      zone: s.zone,
      reportedAt,
      reporter: s.reporter,
      dog: s.dog,
      care,
      municipalityNotifiedAt:
        s.notifiedAfterH === null ? null : at(now, reportedMs - s.notifiedAfterH * HOUR),
      dogOutcome: s.outcome ?? "pending",
      closedAt: s.outcome === "moved_to_shelter" ? at(now, reportedMs - 3 * DAY) : null,
      source: "form",
    };
  });

  return {
    config: {
      campusName: "Demo Institute of Technology",
      nodalOfficer: {
        name: "Prof. A. Joshi (demo)",
        designation: "Physical Director",
        displayedAtEntrance: true,
      },
      lastAwarenessSession: isoDate(at(now, 70 * DAY)),
      clinicHasArvStock: true,
      immunoglobulinReferralHospital: "District government hospital (demo)",
    },
    incidents,
    inspections: [
      {
        id: "insp-1",
        date: isoDate(at(now, 196 * DAY)),
        zonesChecked: ["canteen", "boys_hostel", "girls_hostel"],
        issuesFound: 2,
      },
      {
        id: "insp-2",
        date: isoDate(at(now, 104 * DAY)),
        zonesChecked: ["canteen", "girls_hostel", "parking", "main_gate"],
        issuesFound: 3,
      },
    ],
  };
}
