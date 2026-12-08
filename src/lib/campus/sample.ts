/**
 * SYNTHETIC demo campus, built relative to `now` so it works on any date. Three planted repeat dogs
 * cover the campus so a plain "brown dog bit me" report finds earlier reports almost anywhere:
 * a brown-and-black dog between the canteen and the girls' hostel, a big brown dog around the gate,
 * parking and blocks, and a brown-and-white pup between the sports ground and the boys' hostel.
 * Add one late municipal report and one missed dose, and every dashboard panel has something to act
 * on. No real institution, person or record is represented.
 */
import { isoDate } from "./activity";
import { buildCarePlan } from "@/lib/saavdhan/guidance";
import { BITE, DAY, HOUR, SPECS } from "./sample-reports";
import type { CampusIncident, CampusState } from "./types";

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
