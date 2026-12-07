/**
 * Campus records. Deliberately no names or phone numbers: a bite gets a case reference the student
 * shows at the clinic, and the officer tracks doses against that reference only.
 */
import { z } from "zod";
import type { DogDescriptor } from "@/lib/dogs/descriptor";
import type { CarePlan } from "@/lib/saavdhan/guidance";
import type { ZoneId } from "./zones";

export const ReportKindSchema = z.enum(["bite", "aggressive", "sighting"]);
export type ReportKind = z.infer<typeof ReportKindSchema>;

/** "demo" is the fictional campus with sample data; "nmiet" is the live pilot at NMIET, Pune. */
export const CampusIdSchema = z.enum(["demo", "nmiet"]);
export type CampusId = z.infer<typeof CampusIdSchema>;

export const ReporterSchema = z.enum(["student", "staff", "visitor", "security"]);
export type Reporter = z.infer<typeof ReporterSchema>;

/**
 * What happened to the dog. On institutional premises the Supreme Court (7 Nov 2025, para 25E)
 * requires removal to a shelter after sterilisation and vaccination, not release back.
 */
export type DogOutcome = "pending" | "moved_to_shelter" | "not_found";

interface DoseStatus {
  visit: number;
  day: number;
  date: string;
  takenAt: string | null;
}

export interface CampusIncident {
  id: string;
  /** Short reference shown to the reporter, e.g. "SV-0412". */
  caseRef: string;
  kind: ReportKind;
  zone: ZoneId;
  /** ISO date-time. */
  reportedAt: string;
  reporter: Reporter;
  dog: DogDescriptor | null;
  /** Bites only: the care plan computed from national guidelines, with dose tracking. */
  care: (CarePlan & { doses: DoseStatus[] }) | null;
  municipalityNotifiedAt: string | null;
  dogOutcome: DogOutcome;
  closedAt: string | null;
  source: "gemini" | "form";
  /** Set only for live pilot reports; absent means the demo campus. */
  campus?: "nmiet";
}

export interface Inspection {
  id: string;
  /** ISO date. */
  date: string;
  zonesChecked: ZoneId[];
  issuesFound: number;
}

export interface CampusConfig {
  campusName: string;
  nodalOfficer: { name: string; designation: string; displayedAtEntrance: boolean } | null;
  /** ISO date of the last awareness session for students and staff. */
  lastAwarenessSession: string | null;
  clinicHasArvStock: boolean;
  immunoglobulinReferralHospital: string | null;
}

export interface CampusState {
  config: CampusConfig;
  incidents: CampusIncident[];
  inspections: Inspection[];
}
