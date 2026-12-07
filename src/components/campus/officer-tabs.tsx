"use client";

import { useState } from "react";
import type { CampusId } from "@/lib/campus/types";
import { NmietPilot } from "./nmiet-pilot";
import { OfficerDashboard } from "./officer-dashboard";

const TABS: { id: CampusId; label: string }[] = [
  { id: "demo", label: "Demo campus" },
  { id: "nmiet", label: "NMIET Talegaon · live" },
];

/** Switches the officer desk between the sample campus and the live NMIET pilot. */
export function OfficerTabs({ initial }: { initial: CampusId }) {
  const [tab, setTab] = useState<CampusId>(initial);
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        <div
          role="tablist"
          aria-label="Campus"
          className="inline-flex rounded-lg border bg-card p-1"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              aria-controls="campus-panel"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${tab === t.id ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {t.id === "nmiet" && (
                <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
              )}
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div id="campus-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === "demo" ? <OfficerDashboard /> : <NmietPilot />}
      </div>
    </>
  );
}
