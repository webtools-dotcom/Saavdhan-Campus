/**
 * Live compliance with the Supreme Court order of 7 Nov 2025 (2025 INSC 1357, para 25) and the
 * UGC/AICTE advisories of Dec 2025 that apply it to colleges. Every status is computed from the
 * incident log and campus settings, with the evidence a nodal officer would show an inspector.
 */
import { daysBetween } from "@/lib/dogs/geo";
import { adherence, isoDate, repeatDogs } from "./activity";
import type { CampusState } from "./types";
import { zoneById } from "./zones";

export type CheckStatus = "ok" | "warn" | "fail";

export interface ComplianceCheck {
  id: string;
  title: string;
  basis: string;
  status: CheckStatus;
  evidence: string;
}

const HOURS = 3_600_000;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function evaluateCompliance(
  state: CampusState,
  now: Date,
): { checks: ComplianceCheck[]; score: number } {
  const today = now.toISOString().slice(0, 10);
  const { config, incidents, inspections } = state;
  const checks: ComplianceCheck[] = [];

  const officer = config.nodalOfficer;
  checks.push({
    id: "nodal_officer",
    title: "Nodal officer named and displayed at the entrance",
    basis: "SC order para 25(C); UGC advisory",
    status: !officer ? "fail" : officer.displayedAtEntrance ? "ok" : "warn",
    evidence: !officer
      ? "No nodal officer appointed."
      : `${officer.name}, ${officer.designation}${officer.displayedAtEntrance ? ", shown at the entrance." : ". Not yet displayed at the entrance."}`,
  });

  const lastInspection = inspections
    .map((i) => i.date)
    .sort()
    .at(-1);
  const sinceInspection = lastInspection ? daysBetween(lastInspection, today) : null;
  checks.push({
    id: "inspection",
    title: "Campus inspection at least every 3 months",
    basis: "UGC advisory; SC order para 25(D)",
    status: sinceInspection !== null && sinceInspection <= 90 ? "ok" : "fail",
    evidence:
      sinceInspection === null
        ? "No inspection on record."
        : sinceInspection <= 90
          ? `Last inspection ${sinceInspection} days ago; next due in ${90 - sinceInspection} days.`
          : `Overdue by ${sinceInspection - 90} days (last one ${sinceInspection} days ago).`,
  });

  const serious = incidents.filter(
    (i) => i.kind !== "sighting" && daysBetween(isoDate(i.reportedAt), today) < 90,
  );
  let late = 0;
  let waiting = 0;
  for (const i of serious) {
    const reported = Date.parse(i.reportedAt);
    const notified = i.municipalityNotifiedAt ? Date.parse(i.municipalityNotifiedAt) : null;
    if (notified !== null) {
      if (notified - reported > 24 * HOURS) late++;
    } else if (now.getTime() - reported > 24 * HOURS) late++;
    else waiting++;
  }
  checks.push({
    id: "municipality_24h",
    title: "Bites and aggressive dogs reported to the municipality within 24 hours",
    basis: "UGC advisory: immediate reporting system",
    status: late > 0 ? "fail" : waiting > 0 ? "warn" : "ok",
    evidence:
      serious.length === 0
        ? "No bites or aggressive dogs in the last 90 days."
        : `${serious.length - late - waiting} of ${serious.length} reported on time${late ? `; ${late} late or not reported` : ""}${waiting ? `; ${waiting} still inside the 24-hour window` : ""}.`,
  });

  const dogs = repeatDogs(incidents, today).filter((d) => d.bites + d.aggressive > 0);
  const roaming = dogs.filter((d) => d.unresolved);
  checks.push({
    id: "repeat_dogs_removed",
    title: "Dogs that bit or attacked are moved to a shelter, not released on campus",
    basis: "SC order para 25(E)",
    status: roaming.length > 0 ? "fail" : "ok",
    evidence:
      roaming.length === 0
        ? "No repeat-biting dog is still on campus."
        : roaming
            .map(
              (d) =>
                `${plural(d.reportIds.length, "report")} linked to one dog near ${d.area}, still on campus`,
            )
            .join("; ") + ".",
  });

  const highRisk = incidents.filter(
    (i) => zoneById(i.zone).highRisk && daysBetween(isoDate(i.reportedAt), today) < 30,
  );
  checks.push({
    id: "high_risk_zones",
    title: "No dogs living in hostels and the canteen",
    basis: "SC order para 25(D); UGC advisory on closed bins and daily waste removal",
    status: highRisk.length > 0 ? "warn" : "ok",
    evidence:
      highRisk.length === 0
        ? "No reports from hostels or the canteen in 30 days."
        : `${plural(highRisk.length, "report")} from hostels or the canteen in 30 days.`,
  });

  const sinceAwareness = config.lastAwarenessSession
    ? daysBetween(config.lastAwarenessSession, today)
    : null;
  checks.push({
    id: "awareness",
    title: "Awareness session on dog behaviour, bite first aid and reporting",
    basis: "SC order para 25(G); UGC advisory",
    status: sinceAwareness === null ? "fail" : sinceAwareness <= 180 ? "ok" : "warn",
    evidence:
      sinceAwareness === null
        ? "No session on record."
        : `Last session ${sinceAwareness} days ago${sinceAwareness > 180 ? "; repeat it this semester" : ""}.`,
  });

  const referral = config.immunoglobulinReferralHospital;
  checks.push({
    id: "arv_ready",
    title: "Vaccine in the campus clinic and a hospital for immunoglobulin",
    basis: "SC order para 25(F); UGC advisory on clinic readiness",
    status:
      config.clinicHasArvStock && referral
        ? "ok"
        : config.clinicHasArvStock || referral
          ? "warn"
          : "fail",
    evidence: `Clinic vaccine stock: ${config.clinicHasArvStock ? "yes" : "no"}. Immunoglobulin referral: ${referral ?? "not set"}.`,
  });

  const a = adherence(incidents, today);
  checks.push({
    id: "dose_completion",
    title: "Bitten students finish every vaccine dose",
    basis: "National Guidelines for Rabies Prophylaxis, 2019",
    status: a.missed.length > 0 ? "warn" : "ok",
    evidence:
      a.missed.length > 0
        ? `${plural(a.missed.length, "missed dose")}: ${a.missed.map((m) => `${m.caseRef} visit ${m.visit}`).join(", ")}.`
        : `${a.activeCourses} active ${a.activeCourses === 1 ? "course" : "courses"}, no missed doses.`,
  });

  const points = { ok: 1, warn: 0.5, fail: 0 } as const;
  const score = Math.round(
    (100 * checks.reduce((s, c) => s + points[c.status], 0)) / checks.length,
  );
  return { checks, score };
}
