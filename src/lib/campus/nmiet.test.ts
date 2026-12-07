import { describe, expect, it } from "vitest";
import { NMIET, NMIET_ZONES, mapView, project, stateFor } from "./nmiet";
import { demoState } from "./sample";

describe("NMIET pilot map", () => {
  it("projects to Web Mercator world pixels", () => {
    expect(project(0, 0, 0)).toEqual({ x: 128, y: 128 });
    expect(project(0, 180, 1).x).toBe(512);
    expect(project(60, 0, 0).y).toBeLessThan(128);
  });

  it("covers the campus with tiles and keeps every zone inside the view", () => {
    const v = mapView(NMIET.bounds, NMIET.zoom);
    expect(v.tiles.length).toBeGreaterThan(4);
    for (const t of v.tiles) {
      expect(t.x * 256).toBeLessThan(v.x + v.w);
      expect((t.x + 1) * 256).toBeGreaterThan(v.x);
    }
    for (const z of Object.values(NMIET_ZONES)) {
      const p = project(z.lat, z.lng, NMIET.zoom);
      expect(p.x).toBeGreaterThan(v.x);
      expect(p.x).toBeLessThan(v.x + v.w);
      expect(p.y).toBeGreaterThan(v.y);
      expect(p.y).toBeLessThan(v.y + v.h);
    }
  });

  it("keeps pilot reports out of the demo campus and demo data out of the pilot", () => {
    const state = demoState(new Date("2026-12-08T06:00:00Z"));
    const first = state.incidents[0];
    if (!first) throw new Error("demo has incidents");
    const pilot = { ...first, id: "p1", campus: "nmiet" as const };
    const mixed = { ...state, incidents: [...state.incidents, pilot] };
    expect(stateFor(mixed, "nmiet").incidents.map((i) => i.id)).toEqual(["p1"]);
    expect(stateFor(mixed, "nmiet").inspections).toEqual([]);
    expect(stateFor(mixed, "demo").incidents).toHaveLength(state.incidents.length);
  });
});
