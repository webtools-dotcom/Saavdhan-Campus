"use client";

import { useEffect, useRef, useState } from "react";
import type { CampusDashboard } from "@/lib/campus/dashboard";

type Tone = "ok" | "warn" | "bad" | "neutral";
const TEXT: Record<Tone, string> = {
  ok: "text-primary",
  warn: "text-amber-600 dark:text-amber-400",
  bad: "text-destructive",
  neutral: "text-foreground",
};
const STROKE: Record<Tone, string> = {
  ok: "stroke-primary",
  warn: "stroke-amber-500",
  bad: "stroke-destructive",
  neutral: "stroke-foreground",
};

const motionOk = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts from the previous value to the new one; shows the value at once with reduced motion. */
function useCountUp(target: number, ms = 900): number {
  const [shown, setShown] = useState(() => (motionOk() ? 0 : target));
  const from = useRef(shown);
  useEffect(() => {
    if (!motionOk()) return;
    const start = from.current;
    from.current = target;
    const t0 = performance.now();
    let raf = requestAnimationFrame(function tick(t) {
      const p = Math.min(1, (t - t0) / ms);
      setShown(Math.round(start + (target - start) * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return motionOk() ? shown : target;
}

function Stat({
  label,
  value,
  suffix = "",
  tone,
  note,
  children,
}: {
  label: string;
  value: number;
  suffix?: string;
  tone: Tone;
  note: string;
  children?: React.ReactNode;
}) {
  const shown = useCountUp(value);
  return (
    <div className="flex flex-col gap-2 bg-card p-4 sm:p-5">
      <dt className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="flex items-center justify-between gap-3">
        <span className={`text-4xl font-semibold tracking-tight tabular-nums ${TEXT[tone]}`}>
          {`${shown}${suffix}`}
        </span>
        {children}
      </dd>
      <dd className="text-xs leading-relaxed text-muted-foreground sm:text-sm">{note}</dd>
    </div>
  );
}

/** The four numbers a nodal officer is judged on, at a glance. */
export function KpiStrip({ data }: { data: CampusDashboard }) {
  const sum = (k: "bites" | "aggressive" | "sightings") => data.zones.reduce((s, z) => s + z[k], 0);
  const failing = data.checks.filter((c) => c.status !== "ok").length;
  const dangerous = data.repeatDogs.filter((d) => d.unresolved && d.bites + d.aggressive > 0);
  const linked = dangerous.reduce((s, d) => s + d.reportIds.length, 0);
  const missed = data.adherence.missed.length;
  const scoreTone: Tone = data.score >= 80 ? "ok" : data.score >= 50 ? "warn" : "bad";
  const C = 2 * Math.PI * 18;

  return (
    <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border lg:grid-cols-4">
      <Stat
        label="Compliance"
        value={data.score}
        suffix="%"
        tone={scoreTone}
        note={`${failing} of ${data.checks.length} checks need action`}
      >
        <svg viewBox="0 0 44 44" className="size-11 -rotate-90" aria-hidden="true">
          <circle cx="22" cy="22" r="18" className="fill-none stroke-muted" strokeWidth="5" />
          <circle
            cx="22"
            cy="22"
            r="18"
            className={`fill-none transition-[stroke-dasharray] duration-700 motion-reduce:transition-none ${STROKE[scoreTone]}`}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={`${(data.score / 100) * C} ${C}`}
          />
        </svg>
      </Stat>
      <Stat
        label="Bites · 30 days"
        value={sum("bites")}
        tone={sum("bites") > 0 ? "bad" : "ok"}
        note={`${sum("aggressive")} aggressive dogs, ${sum("sightings")} sightings`}
      />
      <Stat
        label="Missed doses"
        value={missed}
        tone={missed > 0 ? "bad" : "ok"}
        note={`${data.adherence.dueThisWeek.length} due in the next 7 days`}
      />
      <Stat
        label="Repeat dogs on campus"
        value={dangerous.length}
        tone={dangerous.length > 0 ? "bad" : "ok"}
        note={
          dangerous.length > 0
            ? `Linked to ${linked} reports, not moved to a shelter`
            : "None linked to repeat bites"
        }
      />
    </dl>
  );
}
