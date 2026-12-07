import { describe, expect, it } from "vitest";
import { addDays, buildSchedule, nextDose } from "./schedule";

describe("buildSchedule", () => {
  it("intradermal course is 4 visits on days 0, 3, 7 and 28", () => {
    const s = buildSchedule("2026-12-03", "intradermal", false);
    expect(s.doses.map((d) => [d.day, d.date])).toEqual([
      [0, "2026-12-03"],
      [3, "2026-12-06"],
      [7, "2026-12-10"],
      [28, "2026-12-31"],
    ]);
    expect(s.immunoglobulinBy).toBeNull();
  });

  it("intramuscular course is 5 visits on days 0, 3, 7, 14 and 28", () => {
    const s = buildSchedule("2026-12-03", "intramuscular", false);
    expect(s.doses.map((d) => d.day)).toEqual([0, 3, 7, 14, 28]);
    expect(s.doses.map((d) => d.visit)).toEqual([1, 2, 3, 4, 5]);
  });

  it("sets the immunoglobulin deadline to day 7", () => {
    expect(buildSchedule("2026-12-03", "intradermal", true).immunoglobulinBy).toBe("2026-12-10");
  });

  it("re-exposure is 2 visits and never adds immunoglobulin", () => {
    const s = buildSchedule("2026-12-03", "re_exposure", true);
    expect(s.doses.map((d) => d.day)).toEqual([0, 3]);
    expect(s.immunoglobulinBy).toBeNull();
  });

  it("crosses months and leap days correctly", () => {
    expect(addDays("2028-02-27", 3)).toBe("2028-03-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("rejects malformed dates", () => {
    expect(() => addDays("03-12-2026", 1)).toThrowError("invalid_date");
    expect(() => addDays("2026-13-45", 1)).toThrowError("invalid_date");
  });
});

describe("nextDose", () => {
  const s = buildSchedule("2026-12-03", "intradermal", false);

  it("returns the next visit on or after today", () => {
    expect(nextDose(s, "2026-12-04")?.visit).toBe(2);
    expect(nextDose(s, "2026-12-06")?.visit).toBe(2);
  });

  it("returns null when the course is complete", () => {
    expect(nextDose(s, "2027-01-01")).toBeNull();
  });
});
