import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CampusDashboard } from "@/lib/campus/dashboard";
import { demoState } from "@/lib/campus/sample";
import { resetRateLimits } from "@/lib/server/rate-limit";
import { resetStore } from "@/lib/server/store";
import { POST } from "./route";

const PIN = "482913";
let state = demoState(new Date());

function post(body: unknown, pin: string | null = PIN) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (pin) headers["x-officer-pin"] = pin;
  return POST(
    new Request("http://localhost/api/officer", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
  );
}

const check = (d: CampusDashboard, id: string) => d.checks.find((c) => c.id === id)?.status;

beforeEach(() => {
  vi.stubEnv("OFFICER_PIN", PIN);
  resetRateLimits();
  state = demoState(new Date());
  resetStore(state);
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/officer", () => {
  it("refuses without the right PIN, and when no PIN is configured", async () => {
    const body = { action: "log_inspection", issuesFound: 0 };
    expect((await post(body, null)).status).toBe(401);
    expect((await post(body, "000000")).status).toBe(401);
    vi.stubEnv("OFFICER_PIN", "");
    expect((await post(body)).status).toBe(401);
  });

  it("rejects unknown actions and actions that do not apply", async () => {
    expect((await post({ action: "delete_everything" })).status).toBe(400);
    const sighting = state.incidents.find((i) => i.kind === "sighting");
    expect((await post({ action: "notify_municipality", incidentId: sighting?.id })).status).toBe(
      400,
    );
    expect((await post({ action: "close", incidentId: "nope" })).status).toBe(400);
  });

  it("logging an inspection fixes the quarterly-inspection check and raises the score", async () => {
    const res = await post({ action: "log_inspection", issuesFound: 1 });
    const d = (await res.json()) as CampusDashboard;
    expect(res.status).toBe(200);
    expect(check(d, "inspection")).toBe("ok");
    expect(d.score).toBeGreaterThan(50);
  });

  it("moving the repeat dogs to a shelter resolves them", async () => {
    const first = (await (
      await post({ action: "log_inspection", issuesFound: 0 })
    ).json()) as CampusDashboard;
    const roaming = first.repeatDogs.filter((r) => r.unresolved);
    expect(roaming.length).toBeGreaterThan(1);
    let d = first;
    for (const dog of roaming) {
      const res = await post({
        action: "dog_outcome",
        incidentIds: dog.reportIds,
        outcome: "moved_to_shelter",
      });
      d = (await res.json()) as CampusDashboard;
    }
    expect(check(d, "repeat_dogs_removed")).toBe("ok");

    const reset = (await (await post({ action: "reset_demo" })).json()) as CampusDashboard;
    expect(reset.repeatDogs[0]?.unresolved).toBe(true);
    expect(reset.score).toBe(50);
  });

  it("records a dose and a municipality notification once", async () => {
    const bite = state.incidents.find((i) => i.care?.doses.some((d) => !d.takenAt));
    if (bite) bite.municipalityNotifiedAt = null;
    resetStore(state);
    const pending = bite?.care?.doses.find((d) => !d.takenAt);
    if (!bite || !pending) throw new Error("demo has a bite with a pending dose");

    const dose = { action: "dose_taken", incidentId: bite.id, visit: pending.visit };
    const d = (await (await post(dose)).json()) as CampusDashboard;
    const row = d.logbook.find((e) => e.id === bite.id);
    expect(row?.dosesTaken).toBe((bite.care?.doses.filter((x) => x.takenAt).length ?? 0) + 1);
    expect((await post(dose)).status).toBe(400);

    const notify = { action: "notify_municipality", incidentId: bite.id };
    expect((await post(notify)).status).toBe(200);
    expect((await post(notify)).status).toBe(400);
    expect((await post({ action: "close", incidentId: bite.id })).status).toBe(200);
  });
});
