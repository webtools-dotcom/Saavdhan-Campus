import { describe, expect, it } from "vitest";
import { adherence, isoDate, repeatDogs, zoneActivity } from "./activity";
import { evaluateCompliance } from "./compliance";
import { newCaseRef, sameDogMatches } from "./incident";
import { demoState } from "./sample";
import type { CampusState } from "./types";
import { ZONES, zonePoint } from "./zones";
import { distanceM } from "@/lib/dogs/geo";

const NOW = new Date("2026-12-08T06:30:00.000Z");
const TODAY = "2026-12-08";

function status(state: CampusState, id: string) {
  return evaluateCompliance(state, NOW).checks.find((c) => c.id === id);
}

describe("zones", () => {
  it("places the canteen and girls' hostel about 110 m apart", () => {
    const d = distanceM(zonePoint("canteen"), zonePoint("girls_hostel"));
    expect(d).toBeGreaterThan(100);
    expect(d).toBeLessThan(125);
  });

  it("marks hostels and the canteen as high risk", () => {
    expect(ZONES.filter((z) => z.highRisk).map((z) => z.id)).toEqual([
      "canteen",
      "boys_hostel",
      "girls_hostel",
    ]);
  });
});

describe("activity on the demo campus", () => {
  const state = demoState(NOW);

  it("links the planted dog's five reports across canteen and girls' hostel", () => {
    const [top] = repeatDogs(state.incidents, TODAY);
    expect(top).toMatchObject({ bites: 2, aggressive: 2, unresolved: true, sterilised: false });
    expect(top?.reportIds).toHaveLength(5);
  });

  it("ranks the canteen and girls' hostel as the riskiest zones", () => {
    const top2 = zoneActivity(state.incidents, TODAY)
      .slice(0, 2)
      .map((z) => z.zone)
      .sort();
    expect(top2).toEqual(["canteen", "girls_hostel"]);
  });

  it("finds the missed and upcoming doses", () => {
    const a = adherence(state.incidents, TODAY);
    expect(a.missed.map((m) => [m.caseRef, m.visit, m.daysLate])).toEqual([
      ["SV-1046", 4, 7],
      ["SV-1043", 2, 1],
    ]);
    expect(a.dueThisWeek.map((d) => [d.caseRef, d.visit])).toEqual([
      ["SV-1062", 3],
      ["SV-1043", 3],
    ]);
    expect(a).toMatchObject({ activeCourses: 4, finishedCourses: 2, completedCourses: 1 });
  });
});

describe("same-dog matching on the demo campus", () => {
  const state = demoState(NOW);
  const said = {
    pattern: "unknown",
    size: "unknown",
    earNotch: "unknown",
    collar: "unknown",
  } as const;

  it("links a plain 'brown dog' report to earlier reports in every zone", () => {
    for (const z of ZONES) {
      const n = sameDogMatches(state, z.id, { ...said, colours: ["brown"] }, TODAY).length;
      expect(n, z.id).toBeGreaterThan(0);
    }
  });

  it("links a 'big brown dog' near the gate to the big brown dog, not the canteen dog", () => {
    const big = { ...said, colours: ["brown" as const], size: "large" as const };
    expect(sameDogMatches(state, "parking", big, TODAY).length).toBeGreaterThan(0);
    expect(sameDogMatches(state, "canteen", big, TODAY)).toEqual([]);
  });

  it("finds three dogs that bit or attacked, each still on campus", () => {
    const serious = repeatDogs(state.incidents, TODAY).filter((d) => d.bites + d.aggressive > 0);
    expect(serious.map((d) => [d.area, d.unresolved])).toEqual([
      ["Canteen", true],
      ["Academic block A", true],
      ["Sports ground", true],
    ]);
  });
});

describe("evaluateCompliance", () => {
  const state = demoState(NOW);

  it("scores the demo campus and explains every check", () => {
    const { checks, score } = evaluateCompliance(state, NOW);
    expect(Object.fromEntries(checks.map((c) => [c.id, c.status]))).toEqual({
      nodal_officer: "ok",
      inspection: "fail",
      municipality_24h: "fail",
      repeat_dogs_removed: "fail",
      high_risk_zones: "warn",
      awareness: "ok",
      arv_ready: "ok",
      dose_completion: "warn",
    });
    expect(score).toBe(50);
    expect(checks.every((c) => c.evidence.length > 10 && c.basis.length > 5)).toBe(true);
  });

  it("states how overdue the inspection is", () => {
    expect(status(state, "inspection")?.evidence).toBe(
      "Overdue by 14 days (last one 104 days ago).",
    );
  });

  it("passes once an inspection is logged and the dog is moved to a shelter", () => {
    const fixed: CampusState = {
      ...state,
      inspections: [
        ...state.inspections,
        { id: "x", date: TODAY, zonesChecked: [], issuesFound: 0 },
      ],
      incidents: state.incidents.map((i) =>
        i.dog?.colours.includes("brown") ? { ...i, dogOutcome: "moved_to_shelter" } : i,
      ),
    };
    expect(status(fixed, "inspection")?.status).toBe("ok");
    expect(status(fixed, "repeat_dogs_removed")?.status).toBe("ok");
  });

  it("fails without a nodal officer, awareness session or vaccine readiness", () => {
    const bare: CampusState = {
      config: {
        campusName: "X",
        nodalOfficer: null,
        lastAwarenessSession: null,
        clinicHasArvStock: false,
        immunoglobulinReferralHospital: null,
      },
      incidents: [],
      inspections: [],
    };
    const { checks, score } = evaluateCompliance(bare, NOW);
    const by = Object.fromEntries(checks.map((c) => [c.id, c.status]));
    expect(by).toMatchObject({
      nodal_officer: "fail",
      inspection: "fail",
      awareness: "fail",
      arv_ready: "fail",
      municipality_24h: "ok",
    });
    expect(score).toBe(50);
  });

  it("gives a bite still inside its 24-hour window a warning, not a failure", () => {
    const fresh: CampusState = {
      ...state,
      incidents: [
        {
          ...(state.incidents[0] ?? ({} as never)),
          id: "fresh",
          reportedAt: new Date(NOW.getTime() - 2 * 3_600_000).toISOString(),
          municipalityNotifiedAt: null,
        },
      ],
    };
    expect(status(fresh, "municipality_24h")?.status).toBe("warn");
  });
});

describe("dates and case numbers", () => {
  it("reads calendar days in India time, not UTC", () => {
    expect(isoDate("2026-12-08T18:00:00.000Z")).toBe("2026-12-08"); // 23:30 IST
    expect(isoDate("2026-12-08T18:30:00.000Z")).toBe("2026-12-09"); // midnight IST
  });

  it("never reuses a case number already on the campus log", () => {
    const refs = ["SV-1043", "SV-1043", "SV-2001"];
    expect(newCaseRef(new Set(["SV-1043"]), () => refs.shift() ?? "SV-9999")).toBe("SV-2001");
    expect(() => newCaseRef(new Set(["SV-1000"]), () => "SV-1000")).toThrow();
  });
});
