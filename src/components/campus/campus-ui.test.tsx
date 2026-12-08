// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReportResponse } from "@/lib/campus/contracts";
import { buildDashboard } from "@/lib/campus/dashboard";
import { demoState } from "@/lib/campus/sample";
import { buildCarePlan } from "@/lib/saavdhan/guidance";
import { NmietPilot } from "./nmiet-pilot";
import { OfficerDashboard } from "./officer-dashboard";
import { ReportPanel } from "./report-panel";
import { ReportResult } from "./report-result";
import { StudentApp } from "./student-app";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const NOW = new Date("2026-12-08T06:30:00.000Z");
const noContrast = { rules: { "color-contrast": { enabled: false } } };

function biteResponse(): ReportResponse {
  return {
    caseRef: "SV-2001",
    kind: "bite",
    zone: "canteen",
    reportedAt: NOW.toISOString(),
    care: buildCarePlan(
      {
        animal: "dog",
        contacts: ["bite_through_skin"],
        previouslyVaccinated: false,
        immunocompromised: false,
      },
      "2026-12-08",
    ),
    explanation: { source: "rules", language: "en", summary: null, nextSteps: ["Wash the wound."] },
    sameDogReports: 5,
    agent: null,
  };
}

describe("student side", () => {
  it("has no axe violations", async () => {
    const { container } = render(<StudentApp />);
    const r = await axe.run(container, noContrast);
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });

  it("shows the case number, 4 visits and the repeat-dog warning for a bite", () => {
    render(<ReportResult result={biteResponse()} />);
    expect(screen.getByText("SV-2001")).toBeTruthy();
    expect(screen.getAllByText(/^Visit \d/)).toHaveLength(4);
    const warning = screen.getByText(/5 earlier reports on campus/);
    // The repeat-dog warning is the first thing in the result, before the case number.
    const caseRef = screen.getByText("SV-2001");
    expect(
      warning.compareDocumentPosition(caseRef) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("switches to the offline form when the model is unavailable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response('{"error":"model_unavailable"}', { status: 503 }))),
    );
    render(<ReportPanel onResult={() => undefined} />);
    fireEvent.change(screen.getByLabelText(/What happened\? Write/), {
      target: { value: "A dog bit my leg near the canteen" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit report" }));
    await waitFor(() => expect(screen.getByRole("status").textContent).toMatch(/not reachable/));
    expect(screen.getByText("Bitten or scratched")).toBeTruthy();
  });

  it("the offline form sends a structured bite", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(Response.json(biteResponse(), { status: 201 })));
    vi.stubGlobal("fetch", fetchMock);
    const onResult = vi.fn();
    render(<ReportPanel onResult={onResult} />);
    fireEvent.click(screen.getByRole("button", { name: "Answer questions instead" }));
    fireEvent.click(screen.getByLabelText("Bite that broke the skin or bled"));
    fireEvent.click(screen.getByRole("button", { name: "Submit report" }));
    await waitFor(() => expect(onResult).toHaveBeenCalled());
    const body = JSON.parse(
      (fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body,
    ) as { mode: string; kind: string; exposure: { contacts: string[] } };
    expect(body).toMatchObject({ mode: "form", kind: "bite" });
    expect(body.exposure.contacts).toEqual(["bite_through_skin"]);
  });
});

describe("officer dashboard", () => {
  it("renders the live dashboard with no axe violations", async () => {
    const dashboard = buildDashboard(demoState(NOW), NOW);
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(Response.json(dashboard))),
    );
    const { container } = render(<OfficerDashboard />);
    await waitFor(() => expect(screen.getByText(/Act first/)).toBeTruthy());
    expect(screen.getByText("50%")).toBeTruthy();
    expect(screen.getAllByRole("row").length).toBeGreaterThan(10);
    const r = await axe.run(container, noContrast);
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });

  it("says when the connection is lost", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );
    render(<OfficerDashboard />);
    await waitFor(() => expect(screen.getByText(/Connection lost/)).toBeTruthy());
  });

  it("unlocks with a PIN and sends officer actions with it", async () => {
    const dashboard = buildDashboard(demoState(NOW), NOW);
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(() =>
      Promise.resolve(Response.json(dashboard)),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<OfficerDashboard />);
    await waitFor(() => expect(screen.getByText(/Act first/)).toBeTruthy());
    expect(screen.queryByRole("button", { name: "Mark moved to shelter" })).toBeNull();
    // A PIN can contain letters, so phones must show the full keyboard.
    expect(screen.getByLabelText("Officer PIN").getAttribute("inputmode")).toBeNull();

    fireEvent.change(screen.getByLabelText("Officer PIN"), { target: { value: "482913" } });
    fireEvent.click(screen.getByRole("button", { name: "Unlock actions" }));
    fireEvent.click(screen.getByRole("button", { name: "Mark moved to shelter" }));

    await waitFor(() => expect(screen.getByText(/moved to a shelter on 5 reports/)).toBeTruthy());
    const call = fetchMock.mock.calls.find(([url]) => url === "/api/officer");
    const init = call?.[1];
    expect(new Headers(init?.headers).get("x-officer-pin")).toBe("482913");
    expect(JSON.parse(init?.body as string)).toMatchObject({ action: "dog_outcome" });
  });
});

describe("NMIET live pilot", () => {
  it("starts empty with real reports only, and labels sample data clearly", async () => {
    const empty = buildDashboard({ ...demoState(NOW), incidents: [], inspections: [] }, NOW);
    const sample = buildDashboard(demoState(NOW), NOW);
    const fetchMock = vi.fn<(url: string) => Promise<Response>>((url) =>
      Promise.resolve(Response.json(url.includes("sample=1") ? sample : empty)),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<NmietPilot />);
    await waitFor(() => expect(screen.getByText("No live reports yet")).toBeTruthy());
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/campus?campus=nmiet");
    expect(screen.queryByText(/Sample data for demonstration only/)).toBeNull();
    const r = await axe.run(container, noContrast);
    expect(r.violations.map((v) => v.id)).toEqual([]);

    fireEvent.click(screen.getByRole("switch", { name: "Sample data" }));
    await waitFor(() => expect(screen.getByText("Sample reports")).toBeTruthy());
    expect(screen.getByText(/Sample data for demonstration only/)).toBeTruthy();
    expect(fetchMock.mock.calls.at(-1)?.[0]).toBe("/api/campus?campus=nmiet&sample=1");
  });
});
