/**
 * What the nodal officer can record. Each action is a pure change to one incident (or a new
 * inspection), so the compliance score and the map move the moment the officer acts.
 */
import { z } from "zod";
import type { CampusIncident } from "./types";
import { ZONES, ZoneIdSchema } from "./zones";

const Id = z.string().min(1).max(64);

export const OfficerActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("notify_municipality"), incidentId: Id }).strict(),
  z
    .object({
      action: z.literal("dose_taken"),
      incidentId: Id,
      visit: z.number().int().min(1).max(5),
    })
    .strict(),
  z
    .object({
      action: z.literal("dog_outcome"),
      incidentIds: z.array(Id).min(1).max(20),
      outcome: z.enum(["moved_to_shelter", "not_found"]),
    })
    .strict(),
  z.object({ action: z.literal("close"), incidentId: Id }).strict(),
  z.object({ action: z.literal("reset_demo") }).strict(),
  z
    .object({
      action: z.literal("log_inspection"),
      zonesChecked: z.array(ZoneIdSchema).max(ZONES.length).optional(),
      issuesFound: z.number().int().min(0).max(100),
    })
    .strict(),
]);
export type OfficerAction = z.infer<typeof OfficerActionSchema>;
type IncidentAction = Exclude<
  OfficerAction,
  { action: "dog_outcome" | "log_inspection" | "reset_demo" }
>;

/** Applies an action to one incident; null when it does not apply (e.g. no such dose). */
export function applyToIncident(
  incident: CampusIncident,
  action: IncidentAction,
  nowIso: string,
): CampusIncident | null {
  switch (action.action) {
    case "notify_municipality":
      if (incident.kind === "sighting" || incident.municipalityNotifiedAt) return null;
      return { ...incident, municipalityNotifiedAt: nowIso };
    case "dose_taken": {
      const care = incident.care;
      const dose = care?.doses.find((d) => d.visit === action.visit);
      if (!care || !dose || dose.takenAt) return null;
      return {
        ...incident,
        care: {
          ...care,
          doses: care.doses.map((d) => (d.visit === action.visit ? { ...d, takenAt: nowIso } : d)),
        },
      };
    }
    case "close":
      return incident.closedAt ? null : { ...incident, closedAt: nowIso };
  }
}
