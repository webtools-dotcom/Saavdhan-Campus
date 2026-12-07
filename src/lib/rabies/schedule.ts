/**
 * Post-exposure vaccine schedules from India's National Guidelines for Rabies Prophylaxis (2019).
 * Dates are calendar days counted from day 0 (first dose), in UTC so time zones never shift a dose.
 */
export type Regimen = "intradermal" | "intramuscular" | "re_exposure";

/** Visit days for each regimen: updated Thai Red Cross (ID), Essen (IM), and re-exposure. */
const REGIMEN_DAYS: Record<Regimen, readonly number[]> = {
  intradermal: [0, 3, 7, 28],
  intramuscular: [0, 3, 7, 14, 28],
  re_exposure: [0, 3],
};

/** Immunoglobulin is given with dose 1, and never later than day 7 after it. */
const RIG_LAST_DAY = 7;

export interface Dose {
  visit: number;
  day: number;
  date: string;
}

export interface DoseSchedule {
  regimen: Regimen;
  doses: Dose[];
  immunoglobulinBy: string | null;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function addDays(isoDate: string, days: number): string {
  if (!ISO_DATE.test(isoDate)) throw new Error("invalid_date");
  const t = Date.parse(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(t)) throw new Error("invalid_date");
  return new Date(t + days * 86_400_000).toISOString().slice(0, 10);
}

export function buildSchedule(
  day0: string,
  regimen: Regimen,
  needsImmunoglobulin: boolean,
): DoseSchedule {
  return {
    regimen,
    doses: REGIMEN_DAYS[regimen].map((day, i) => ({ visit: i + 1, day, date: addDays(day0, day) })),
    immunoglobulinBy:
      needsImmunoglobulin && regimen !== "re_exposure" ? addDays(day0, RIG_LAST_DAY) : null,
  };
}

/** The next dose on or after `today`, or null once the course is complete. */
export function nextDose(schedule: DoseSchedule, today: string): Dose | null {
  return schedule.doses.find((d) => d.date >= today) ?? null;
}
