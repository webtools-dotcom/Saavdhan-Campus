/** Request and response contracts for the campus API, shared by routes and the browser. */
import { z } from "zod";
import { DogDescriptorSchema } from "@/lib/dogs/descriptor";
import { type CarePlan, ExposureFactsSchema } from "@/lib/saavdhan/guidance";
import { CampusIdSchema, ReportKindSchema, ReporterSchema, type ReportKind } from "./types";
import { type ZoneId, ZoneIdSchema } from "./zones";

export const ReportRequestSchema = z.discriminatedUnion("mode", [
  z
    .object({
      mode: z.literal("text"),
      text: z.string().trim().min(5).max(1200),
      zone: ZoneIdSchema,
      reporter: ReporterSchema,
      campus: CampusIdSchema.optional(),
      /** From a photo via /api/describe-dog; overrides what the text says about the dog. */
      dog: DogDescriptorSchema.nullable().optional(),
    })
    .strict(),
  z
    .object({
      mode: z.literal("form"),
      kind: ReportKindSchema,
      zone: ZoneIdSchema,
      reporter: ReporterSchema,
      campus: CampusIdSchema.optional(),
      exposure: ExposureFactsSchema.nullable(),
      dog: DogDescriptorSchema.nullable(),
    })
    .strict()
    .refine((r) => (r.kind === "bite") === (r.exposure !== null), {
      message: "a bite needs exposure facts; other kinds must not have them",
    }),
]);
export type ReportRequest = z.infer<typeof ReportRequestSchema>;

export interface ReportResponse {
  caseRef: string;
  kind: ReportKind;
  zone: ZoneId;
  reportedAt: string;
  care: CarePlan | null;
  explanation: {
    source: "gemini" | "rules";
    language: "en" | "hi" | "mr";
    summary: string | null;
    nextSteps: string[];
  };
  /** Earlier campus reports that are likely the same dog. */
  sameDogReports: number;
  agent: {
    model: string;
    turns: number;
    latencyMs: number;
    promptTokens: number;
    outputTokens: number;
    steps: { tool: string; ok: boolean; ms: number }[];
  } | null;
}
