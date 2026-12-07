/** Builds a new incident record from validated report facts. Pure apart from the ids passed in. */
import type { DogDescriptor } from "@/lib/dogs/descriptor";
import { type DogMatch, findLikelySameDog } from "@/lib/dogs/match";
import type { CarePlan } from "@/lib/saavdhan/guidance";
import { isoDate } from "./activity";
import type { CampusIncident, CampusState, ReportKind, Reporter } from "./types";
import { type ZoneId, zoneById, zonePoint } from "./zones";

export function createIncident(input: {
  id: string;
  caseRef: string;
  now: Date;
  kind: ReportKind;
  zone: ZoneId;
  reporter: Reporter;
  dog: DogDescriptor | null;
  care: CarePlan | null;
  source: CampusIncident["source"];
}): CampusIncident {
  const { care } = input;
  return {
    id: input.id,
    caseRef: input.caseRef,
    kind: input.kind,
    zone: input.zone,
    reportedAt: input.now.toISOString(),
    reporter: input.reporter,
    dog: input.dog,
    care: care
      ? { ...care, doses: (care.schedule?.doses ?? []).map((d) => ({ ...d, takenAt: null })) }
      : null,
    municipalityNotifiedAt: null,
    dogOutcome: "pending",
    closedAt: null,
    source: input.source,
  };
}

/** Earlier campus reports that are likely the same dog as a new report in `zone` today. */
export function sameDogMatches(
  state: CampusState,
  zone: ZoneId,
  dog: DogDescriptor | null,
  today: string,
): DogMatch[] {
  if (!dog) return [];
  const report = { id: "new", date: today, ...zonePoint(zone), area: zoneById(zone).name, dog };
  const others = state.incidents.map((i) => ({
    id: i.id,
    date: isoDate(i.reportedAt),
    ...zonePoint(i.zone),
    area: zoneById(i.zone).name,
    dog: i.dog,
  }));
  return findLikelySameDog(report, others);
}

function randomCaseRef(): string {
  const n = (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) % 9000;
  return `SV-${1000 + n}`;
}

/** A case number no other report on this campus uses, so the officer never confuses two cases. */
export function newCaseRef(taken: Set<string>, random = randomCaseRef): string {
  // ponytail: random retry; fine far below 9,000 cases, widen the range for a large campus.
  for (let i = 0; i < 100; i++) {
    const ref = random();
    if (!taken.has(ref)) return ref;
  }
  throw new Error("case_ref_space_full");
}
