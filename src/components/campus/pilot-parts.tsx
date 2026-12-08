"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { CampusDashboard } from "@/lib/campus/dashboard";
import { NMIET_ZONES } from "@/lib/campus/nmiet";
import { timeAgo } from "./logbook";

const KIND = {
  bite: { label: "Bite", cls: "border-destructive/40 bg-destructive/10 text-destructive" },
  aggressive: {
    label: "Aggressive",
    cls: "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-400",
  },
  sighting: { label: "Sighting", cls: "border-border bg-muted text-muted-foreground" },
} as const;

/** Switch between real pilot reports and clearly labelled sample data. */
export function SampleSwitch({ sample, onToggle }: { sample: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={sample}
      onClick={onToggle}
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${sample ? "border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-400" : "bg-card text-muted-foreground hover:text-foreground"}`}
    >
      <span
        aria-hidden="true"
        className={`relative h-3.5 w-6 rounded-full transition-colors ${sample ? "bg-amber-500" : "bg-muted-foreground/30"}`}
      >
        <span
          className={`absolute top-0.5 size-2.5 rounded-full bg-white transition-[left] ${sample ? "left-3" : "left-0.5"}`}
        />
      </span>
      Sample data
    </button>
  );
}

/** Headline numbers for the pilot campus over the last 30 days. */
export function PilotStats({ data }: { data: CampusDashboard | null }) {
  const sum = (k: "bites" | "aggressive" | "sightings") =>
    data ? data.zones.reduce((s, z) => s + z[k], 0) : 0;
  const repeat = data
    ? data.repeatDogs.filter((d) => d.unresolved && d.bites + d.aggressive > 0)
    : [];
  return (
    <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border">
      {[
        {
          label: "Reports · 30 days",
          value: sum("bites") + sum("aggressive") + sum("sightings"),
        },
        { label: "Bites", value: sum("bites"), bad: sum("bites") > 0 },
        { label: "Repeat dogs", value: repeat.length, bad: repeat.length > 0 },
      ].map((s) => (
        <div key={s.label} className="bg-card p-4">
          <dt className="font-mono text-[10px] tracking-[0.12em] text-muted-foreground uppercase sm:text-[11px]">
            {s.label}
          </dt>
          <dd
            className={`mt-2 text-3xl font-semibold tracking-tight tabular-nums ${s.bad ? "text-destructive" : ""}`}
          >
            {data ? s.value : "–"}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The latest eight reports, newest highlighted as it arrives. */
export function PilotFeed({
  data,
  fresh,
  sample,
}: {
  data: CampusDashboard | null;
  fresh: ReadonlySet<string>;
  sample: boolean;
}) {
  const empty = data?.logbook.length === 0;
  return (
    <section aria-labelledby="pilot-feed" className="rounded-xl border bg-card">
      <div className="flex items-baseline justify-between gap-3 border-b px-5 py-4">
        <h2 id="pilot-feed" className="font-semibold">
          {sample ? "Sample reports" : "Live reports"}
        </h2>
        <p className="font-mono text-xs text-muted-foreground">
          {data ? `${data.logbook.length} total` : "loading"}
        </p>
      </div>
      {!data ? (
        <div className="space-y-2 p-5">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      ) : empty ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">
          Nothing reported on this campus yet. Reports from the pilot link show up here first.
        </p>
      ) : (
        <ul className="divide-y">
          {data.logbook.slice(0, 8).map((e) => (
            <li
              key={e.id}
              className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-sm transition-colors ${fresh.has(e.id) ? "bg-primary/10" : ""}`}
            >
              <span className="font-mono font-medium">{e.caseRef}</span>
              <span
                className={`rounded-md border px-1.5 py-0.5 text-xs font-medium ${KIND[e.kind].cls}`}
              >
                {KIND[e.kind].label}
                {e.category ? ` · ${e.category}` : ""}
              </span>
              <span>{NMIET_ZONES[e.zone].label}</span>
              <span className="ml-auto text-xs text-muted-foreground">
                {timeAgo(e.reportedAt, data.now)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
