import { describe, expect, it } from "vitest";
import { type ExposureInput, assessExposure } from "./exposure";

const base: ExposureInput = {
  animal: "dog",
  contacts: ["touch_or_feed"],
  previouslyVaccinated: false,
  immunocompromised: false,
};

describe("assessExposure", () => {
  it("category I (touch, lick on intact skin) needs only washing", () => {
    const a = assessExposure({ ...base, contacts: ["touch_or_feed", "lick_intact_skin"] });
    expect(a).toMatchObject({
      category: "I",
      needsVaccine: false,
      needsImmunoglobulin: false,
      urgency: "wash_only",
    });
  });

  it("category II (scratch without blood) needs the vaccine today, no immunoglobulin", () => {
    const a = assessExposure({ ...base, contacts: ["scratch_no_blood"] });
    expect(a).toMatchObject({
      category: "II",
      needsVaccine: true,
      needsImmunoglobulin: false,
      urgency: "today",
    });
  });

  it("a bleeding bite is category III and needs vaccine plus immunoglobulin immediately", () => {
    const a = assessExposure({ ...base, contacts: ["bite_through_skin"] });
    expect(a).toMatchObject({
      category: "III",
      needsVaccine: true,
      needsImmunoglobulin: true,
      urgency: "immediately",
    });
  });

  it("takes the most severe contact when there are several", () => {
    expect(
      assessExposure({ ...base, contacts: ["lick_intact_skin", "saliva_on_mucosa"] }).category,
    ).toBe("III");
  });

  it("treats a monkey scratch as category III", () => {
    const a = assessExposure({ ...base, animal: "monkey", contacts: ["scratch_no_blood"] });
    expect(a.category).toBe("III");
    expect(a.reasons).toContain("wild_or_monkey_is_category_iii");
  });

  it("does not raise simple touching of a wild animal", () => {
    expect(assessExposure({ ...base, animal: "wild" }).category).toBe("I");
  });

  it("previously vaccinated people get no immunoglobulin", () => {
    const a = assessExposure({
      ...base,
      contacts: ["bite_through_skin"],
      previouslyVaccinated: true,
    });
    expect(a.needsVaccine).toBe(true);
    expect(a.needsImmunoglobulin).toBe(false);
    expect(a.reasons).toContain("previously_vaccinated_no_rig");
  });

  it("immunocompromised people get immunoglobulin for category II too", () => {
    const a = assessExposure({ ...base, contacts: ["scratch_no_blood"], immunocompromised: true });
    expect(a.needsImmunoglobulin).toBe(true);
    expect(a.reasons).toContain("immunocompromised_needs_rig");
  });

  it("asks to observe only dogs and cats for 10 days", () => {
    expect(assessExposure(base).observeAnimal10Days).toBe(true);
    expect(assessExposure({ ...base, animal: "cat" }).observeAnimal10Days).toBe(true);
    expect(assessExposure({ ...base, animal: "monkey" }).observeAnimal10Days).toBe(false);
  });

  it("sends domestic rodent bites to a doctor without claiming a vaccine is due", () => {
    const a = assessExposure({
      ...base,
      animal: "rodent_domestic",
      contacts: ["bite_through_skin"],
    });
    expect(a).toMatchObject({ needsVaccine: false, urgency: "see_doctor" });
    expect(a.reasons).toContain("domestic_rodent_usually_no_pep");
  });

  it("never returns 'no care' for any category II or III dog exposure", () => {
    const risky = [
      "nibble_uncovered_skin",
      "scratch_no_blood",
      "scratch_bleeding",
      "bite_through_skin",
      "lick_broken_skin",
      "saliva_on_mucosa",
    ] as const;
    for (const contact of risky) {
      const a = assessExposure({ ...base, contacts: [contact] });
      expect(a.needsVaccine, contact).toBe(true);
      expect(a.urgency, contact).not.toBe("wash_only");
    }
  });
});
