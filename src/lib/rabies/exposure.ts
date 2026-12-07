/**
 * Exposure assessment after an animal bite, following India's National Guidelines for Rabies
 * Prophylaxis (NRCP, 2019). Pure and deterministic: the model never decides a category.
 * Rule of the guideline: when in doubt, start the vaccine. Nothing here ever says "no care needed"
 * for a category II or III exposure.
 */
import { z } from "zod";

export const AnimalSchema = z.enum(["dog", "cat", "monkey", "wild", "rodent_domestic", "other"]);
export type Animal = z.infer<typeof AnimalSchema>;

export const ContactSchema = z.enum([
  "touch_or_feed",
  "lick_intact_skin",
  "nibble_uncovered_skin",
  "scratch_no_blood",
  "scratch_bleeding",
  "bite_through_skin",
  "lick_broken_skin",
  "saliva_on_mucosa",
]);
export type Contact = z.infer<typeof ContactSchema>;

export interface ExposureInput {
  animal: Animal;
  contacts: Contact[];
  previouslyVaccinated: boolean;
  immunocompromised: boolean;
}

type Category = "I" | "II" | "III";
type Urgency = "wash_only" | "today" | "immediately" | "see_doctor";
type ReasonCode =
  | "contact_category"
  | "wild_or_monkey_is_category_iii"
  | "previously_vaccinated_no_rig"
  | "immunocompromised_needs_rig"
  | "observe_animal_10_days"
  | "domestic_rodent_usually_no_pep";

export interface ExposureAssessment {
  category: Category;
  needsVaccine: boolean;
  needsImmunoglobulin: boolean;
  observeAnimal10Days: boolean;
  urgency: Urgency;
  reasons: ReasonCode[];
}

const CONTACT_CATEGORY: Record<Contact, Category> = {
  touch_or_feed: "I",
  lick_intact_skin: "I",
  nibble_uncovered_skin: "II",
  scratch_no_blood: "II",
  scratch_bleeding: "III",
  bite_through_skin: "III",
  lick_broken_skin: "III",
  saliva_on_mucosa: "III",
};

const RANK: Record<Category, number> = { I: 1, II: 2, III: 3 };

function worst(contacts: Contact[]): Category {
  return contacts
    .map((c) => CONTACT_CATEGORY[c])
    .reduce<Category>((a, b) => (RANK[b] > RANK[a] ? b : a), "I");
}

export function assessExposure(input: ExposureInput): ExposureAssessment {
  const reasons: ReasonCode[] = ["contact_category"];
  let category = worst(input.contacts);

  // Wild animal and monkey exposures beyond simple touching are treated as category III.
  if ((input.animal === "wild" || input.animal === "monkey") && category !== "I") {
    category = "III";
    reasons.push("wild_or_monkey_is_category_iii");
  }

  const observeAnimal10Days = input.animal === "dog" || input.animal === "cat";
  if (observeAnimal10Days) reasons.push("observe_animal_10_days");

  // Domestic rodents do not ordinarily need prophylaxis, but a doctor should still see the wound.
  if (input.animal === "rodent_domestic" && category !== "I") {
    reasons.push("domestic_rodent_usually_no_pep");
    return {
      category,
      needsVaccine: false,
      needsImmunoglobulin: false,
      observeAnimal10Days: false,
      urgency: "see_doctor",
      reasons,
    };
  }

  const needsVaccine = category !== "I";
  let needsImmunoglobulin = false;
  if (input.previouslyVaccinated) {
    if (category !== "I") reasons.push("previously_vaccinated_no_rig");
  } else if (category === "III") {
    needsImmunoglobulin = true;
  } else if (category === "II" && input.immunocompromised) {
    needsImmunoglobulin = true;
    reasons.push("immunocompromised_needs_rig");
  }

  const urgency: Urgency =
    category === "I" ? "wash_only" : category === "II" ? "today" : "immediately";

  return { category, needsVaccine, needsImmunoglobulin, observeAnimal10Days, urgency, reasons };
}
