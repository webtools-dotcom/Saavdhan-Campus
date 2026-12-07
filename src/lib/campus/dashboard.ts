/** Everything the nodal officer's dashboard shows, computed in one pure pass over campus state. */
import {
  type Adherence,
  type CampusRepeatDog,
  type ZoneActivity,
  adherence,
  isoDate,
  repeatDogs,
  zoneActivity,
} from "./activity";
import { type ComplianceCheck, evaluateCompliance } from "./compliance";
import type { CampusConfig, CampusIncident, CampusState, DogOutcome, ReportKind } from "./types";
import { type ZoneId, zoneById } from "./zones";

export interface LogEntry {
  id: string;
  caseRef: string;
  kind: ReportKind;
  zone: ZoneId;
  zoneName: string;
  reportedAt: string;
  category: "I" | "II" | "III" | null;
  municipalityNotifiedAt: string | null;
  dogOutcome: DogOutcome;
  closedAt: string | null;
  dosesTaken: number;
  dosesTotal: number;
  source: CampusIncident["source"];
}

export interface CampusDashboard {
  now: string;
  config: CampusConfig;
  score: number;
  checks: ComplianceCheck[];
  zones: ZoneActivity[];
  repeatDogs: CampusRepeatDog[];
  adherence: Adherence;
  lastInspection: string | null;
  logbook: LogEntry[];
}

export function buildDashboard(state: CampusState, now: Date): CampusDashboard {
  const today = isoDate(now.toISOString());
  const { checks, score } = evaluateCompliance(state, now);
  return {
    now: now.toISOString(),
    config: state.config,
    score,
    checks,
    zones: zoneActivity(state.incidents, today),
    repeatDogs: repeatDogs(state.incidents, today),
    adherence: adherence(state.incidents, today),
    lastInspection:
      state.inspections
        .map((i) => i.date)
        .sort()
        .at(-1) ?? null,
    logbook: [...state.incidents]
      .sort((a, b) => b.reportedAt.localeCompare(a.reportedAt))
      .slice(0, 50)
      .map((i) => ({
        id: i.id,
        caseRef: i.caseRef,
        kind: i.kind,
        zone: i.zone,
        zoneName: zoneById(i.zone).name,
        reportedAt: i.reportedAt,
        category: i.care?.assessment.category ?? null,
        municipalityNotifiedAt: i.municipalityNotifiedAt,
        dogOutcome: i.dogOutcome,
        closedAt: i.closedAt,
        dosesTaken: i.care?.doses.filter((d) => d.takenAt).length ?? 0,
        dosesTotal: i.care?.doses.length ?? 0,
        source: i.source,
      })),
  };
}
