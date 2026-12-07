/**
 * Derived campus views: repeat dogs, zone activity and vaccine-course adherence. Pure functions
 * over the incident log; nothing here calls a model.
 */
import { daysBetween } from "@/lib/dogs/geo";
import { type DogSighting, type RepeatDog, clusterRepeatDogs } from "@/lib/dogs/match";
import type { CampusIncident } from "./types";
import { type ZoneId, ZONES, zoneById, zonePoint } from "./zones";

const INDIA_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });

/**
 * The calendar day (YYYY-MM-DD) of an instant in India time. Vaccine day 0, "today" and day
 * counts must follow the campus clock, not UTC, or a 1 AM bite would be dated the day before.
 */
export const isoDate = (iso: string): string => INDIA_DAY.format(new Date(iso));

function recent(incidents: CampusIncident[], today: string, windowDays: number) {
  return incidents.filter((i) => {
    const age = daysBetween(isoDate(i.reportedAt), today);
    return age >= 0 && age < windowDays;
  });
}

function toSighting(i: CampusIncident): DogSighting {
  return {
    id: i.id,
    date: isoDate(i.reportedAt),
    ...zonePoint(i.zone),
    area: zoneById(i.zone).name,
    dog: i.dog,
  };
}

export interface CampusRepeatDog extends RepeatDog {
  bites: number;
  aggressive: number;
  /** Still on campus: no linked report records a move to a shelter. */
  unresolved: boolean;
}

/** Dogs linked to 2+ reports in the last 30 days, with how dangerous they have been. */
export function repeatDogs(incidents: CampusIncident[], today: string): CampusRepeatDog[] {
  const window = recent(incidents, today, 30);
  const byId = new Map(window.map((i) => [i.id, i]));
  return clusterRepeatDogs(window.map(toSighting)).map((d) => {
    const linked = d.reportIds.map((id) => byId.get(id)).filter((i) => i !== undefined);
    return {
      ...d,
      bites: linked.filter((i) => i.kind === "bite").length,
      aggressive: linked.filter((i) => i.kind === "aggressive").length,
      unresolved: !linked.some((i) => i.dogOutcome === "moved_to_shelter"),
    };
  });
}

export interface ZoneActivity {
  zone: ZoneId;
  name: string;
  highRisk: boolean;
  bites: number;
  aggressive: number;
  sightings: number;
  /** bites × 3 + aggressive × 2 + sightings × 1, doubled in a high-risk zone. */
  score: number;
}

export function zoneActivity(
  incidents: CampusIncident[],
  today: string,
  windowDays = 30,
): ZoneActivity[] {
  const window = recent(incidents, today, windowDays);
  return ZONES.map((z) => {
    const here = window.filter((i) => i.zone === z.id);
    const bites = here.filter((i) => i.kind === "bite").length;
    const aggressive = here.filter((i) => i.kind === "aggressive").length;
    const sightings = here.filter((i) => i.kind === "sighting").length;
    const base = bites * 3 + aggressive * 2 + sightings;
    return {
      zone: z.id,
      name: z.name,
      highRisk: z.highRisk,
      bites,
      aggressive,
      sightings,
      score: z.highRisk ? base * 2 : base,
    };
  }).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

interface DoseDue {
  incidentId: string;
  caseRef: string;
  visit: number;
  date: string;
}

export interface Adherence {
  activeCourses: number;
  dueThisWeek: DoseDue[];
  missed: (DoseDue & { daysLate: number })[];
  /** Courses whose last dose date has passed, and how many of them were fully taken. */
  finishedCourses: number;
  completedCourses: number;
}

/** Vaccine courses of bite victims: who is due this week, who missed a dose, who finished. */
export function adherence(incidents: CampusIncident[], today: string): Adherence {
  const out: Adherence = {
    activeCourses: 0,
    dueThisWeek: [],
    missed: [],
    finishedCourses: 0,
    completedCourses: 0,
  };
  for (const i of incidents) {
    const doses = i.care?.doses;
    if (!doses?.length) continue;
    const last = doses.at(-1);
    if (last && last.date < today) {
      out.finishedCourses++;
      if (doses.every((d) => d.takenAt)) out.completedCourses++;
    } else {
      out.activeCourses++;
    }
    for (const d of doses) {
      if (d.takenAt) continue;
      const base = { incidentId: i.id, caseRef: i.caseRef, visit: d.visit, date: d.date };
      const ahead = daysBetween(today, d.date);
      if (ahead < 0) out.missed.push({ ...base, daysLate: -ahead });
      else if (ahead <= 6) out.dueThisWeek.push(base);
    }
  }
  out.dueThisWeek.sort((a, b) => a.date.localeCompare(b.date));
  out.missed.sort((a, b) => b.daysLate - a.daysLate);
  return out;
}
