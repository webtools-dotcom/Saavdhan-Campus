/**
 * Medical care plan for one exposure: category, dose schedule and fixed next steps.
 * Pure. Used by both the Gemini agent (via a tool) and the offline form, so the facts are identical.
 */
import { z } from "zod";
import {
  AnimalSchema,
  ContactSchema,
  type ExposureAssessment,
  assessExposure,
} from "@/lib/rabies/exposure";
import { type DoseSchedule, buildSchedule } from "@/lib/rabies/schedule";

export const ExposureFactsSchema = z.object({
  animal: AnimalSchema,
  contacts: z.array(ContactSchema).min(1).max(8),
  previouslyVaccinated: z.boolean(),
  immunocompromised: z.boolean(),
});
export type ExposureFacts = z.infer<typeof ExposureFactsSchema>;

export interface CarePlan {
  assessment: ExposureAssessment;
  schedule: DoseSchedule | null;
}

export function buildCarePlan(facts: ExposureFacts, day0: string): CarePlan {
  const assessment = assessExposure(facts);
  const schedule = assessment.needsVaccine
    ? buildSchedule(
        day0,
        facts.previouslyVaccinated ? "re_exposure" : "intradermal",
        assessment.needsImmunoglobulin,
      )
    : null;
  return { assessment, schedule };
}

const STEP_TEXT = {
  wash: "Wash the wound with soap and running water for 15 minutes, right now.",
  noTouch: "Do not apply chilli, oil, turmeric or bandage it tightly.",
  immediately: "Go to a government hospital for the anti-rabies vaccine and immunoglobulin today.",
  today: "Get the first anti-rabies vaccine dose today at a government hospital.",
  doctor: "Show the wound to a doctor today.",
  observe: "If you can, watch the dog for 10 days and tell the doctor if it falls sick or dies.",
  finish: "Finish every dose on the dates shown, even if the wound heals.",
  helpline: "Rabies helpline: 15400. Emergency: 112.",
} as const;

/** Deterministic next steps, used offline and as the safety fallback for the model's text. */
export function ruleSteps(a: ExposureAssessment): string[] {
  const steps: string[] = [STEP_TEXT.wash, STEP_TEXT.noTouch];
  if (a.urgency === "immediately") steps.push(STEP_TEXT.immediately);
  else if (a.urgency === "today") steps.push(STEP_TEXT.today);
  else if (a.urgency === "see_doctor") steps.push(STEP_TEXT.doctor);
  if (a.observeAnimal10Days && a.needsVaccine) steps.push(STEP_TEXT.observe);
  if (a.needsVaccine) steps.push(STEP_TEXT.finish);
  steps.push(STEP_TEXT.helpline);
  return steps;
}

/**
 * Rejects model text that could undo the medical advice: telling someone a needed vaccine is
 * unnecessary, or inventing dates. Plain pattern checks, deliberately strict.
 */
export function isSafeExplanation(text: string, a: ExposureAssessment): boolean {
  if (/\b\d{1,2}[/-]\d{1,2}\b|\b20\d\d-\d\d-\d\d\b/.test(text)) return false;
  if (!a.needsVaccine) return true;
  return !/(no|not|don't|dont|without)\s+(need|needed|necessary|required)|vaccine (is )?not|गरज नाही|ज़रूरत नहीं|जरूरत नहीं|आवश्यक नाही/i.test(
    text,
  );
}
