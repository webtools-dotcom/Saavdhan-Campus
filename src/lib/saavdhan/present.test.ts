import { describe, expect, it } from "vitest";
import { assessExposure } from "@/lib/rabies/exposure";
import { buildSchedule } from "@/lib/rabies/schedule";
import { buildIcs, formatDay, matchConfidence, urgencyHeadline } from "./present";

describe("present", () => {
  it("formats ISO dates as short Indian-English day labels", () => {
    expect(formatDay("2026-12-09")).toBe("Wed, 9 Dec");
  });

  it("only calls a match likely from 0.85 up", () => {
    expect(matchConfidence(0.7)).toBe("possibly");
    expect(matchConfidence(0.85)).toBe("likely");
  });

  it("words every urgency level", () => {
    const base = { animal: "dog", previouslyVaccinated: false, immunocompromised: false } as const;
    expect(urgencyHeadline(assessExposure({ ...base, contacts: ["bite_through_skin"] }))).toMatch(
      /immunoglobulin/,
    );
    expect(urgencyHeadline(assessExposure({ ...base, contacts: ["scratch_no_blood"] }))).toMatch(
      /vaccine today/,
    );
    expect(urgencyHeadline(assessExposure({ ...base, contacts: ["touch_or_feed"] }))).toMatch(
      /no vaccine/,
    );
    expect(
      urgencyHeadline(
        assessExposure({ ...base, animal: "rodent_domestic", contacts: ["bite_through_skin"] }),
      ),
    ).toMatch(/doctor/);
  });

  it("builds a calendar with one event and an evening-before alarm per dose", () => {
    const ics = buildIcs(buildSchedule("2026-12-06", "intradermal", true));
    expect(ics.startsWith("BEGIN:VCALENDAR")).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(4);
    expect(ics).toContain("DTSTART;VALUE=DATE:20261209");
    expect(ics).toContain("SUMMARY:Anti-rabies vaccine: dose 4 of 4");
    expect(ics.match(/TRIGGER:-PT6H/g)).toHaveLength(4);
    expect(ics).toContain("\r\n");
  });
});
