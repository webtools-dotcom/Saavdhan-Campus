"use client";

import { Check, Copy, ExternalLink, FlaskConical } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { CampusDashboard } from "@/lib/campus/dashboard";
import { NMIET, NMIET_ZONES } from "@/lib/campus/nmiet";
import { timeAgo } from "./logbook";
import { SatelliteMap } from "./satellite-map";

const POLL_MS = 5_000;
const KIND = {
  bite: { label: "Bite", cls: "border-destructive/40 bg-destructive/10 text-destructive" },
  aggressive: {
    label: "Aggressive",
    cls: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  sighting: { label: "Sighting", cls: "border-border bg-muted text-muted-foreground" },
} as const;

const noop = () => () => undefined;

/** Live pilot at NMIET: real reports on the real campus, or clearly labelled sample data. */
export function NmietPilot() {
  const [sample, setSample] = useState(false);
  const [data, setData] = useState<CampusDashboard | null>(null);
  const [error, setError] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);
  const seen = useRef<Set<string> | null>(null);
  const origin = useSyncExternalStore(
    noop,
    () => window.location.origin,
    () => "",
  );
  const link = `${origin}/?campus=nmiet`;

  useEffect(() => {
    let cancelled = false;
    seen.current = null;
    const load = async () => {
      try {
        const res = await fetch(`/api/campus?campus=nmiet${sample ? "&sample=1" : ""}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(String(res.status));
        const next = (await res.json()) as CampusDashboard;
        if (cancelled) return;
        const ids = next.logbook.map((e) => e.id);
        if (seen.current) {
          const known = seen.current;
          setFresh((cur) => new Set([...cur, ...ids.filter((id) => !known.has(id))]));
        }
        seen.current = new Set(ids);
        setData(next);
        setError(false);
      } catch {
        if (!cancelled) setError(true);
      }
    };
    void load();
    const id = setInterval(() => void load(), POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [sample]);

  const toggle = () => {
    setSample((s) => !s);
    setData(null);
    setFresh(new Set());
  };
  const copy = () => {
    void navigator.clipboard?.writeText(link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const sum = (k: "bites" | "aggressive" | "sightings") =>
    data ? data.zones.reduce((s, z) => s + z[k], 0) : 0;
  const repeat = data
    ? data.repeatDogs.filter((d) => d.unresolved && d.bites + d.aggressive > 0)
    : [];
  const empty = data?.logbook.length === 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-xs tracking-[0.14em] text-primary uppercase">
            Live pilot · real campus
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {NMIET.name}
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
            Reports sent from the pilot link land on the real campus map within 5 seconds.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <p
            className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs text-muted-foreground"
            aria-live="polite"
          >
            <span className="relative flex size-2" aria-hidden="true">
              {!error && (
                <span className="absolute inline-flex size-full rounded-full bg-primary opacity-60 motion-safe:animate-ping" />
              )}
              <span
                className={`relative inline-flex size-2 rounded-full ${error ? "bg-destructive" : "bg-primary"}`}
              />
            </span>
            {error ? "Connection lost, retrying" : "Live · updates every 5 seconds"}
          </p>
          <button
            type="button"
            role="switch"
            aria-checked={sample}
            onClick={toggle}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${sample ? "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-400" : "bg-card text-muted-foreground hover:text-foreground"}`}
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
        </div>
      </header>

      {sample && (
        <p
          role="note"
          className="mt-6 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm"
        >
          <FlaskConical
            className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          <span>
            <strong className="font-semibold">Sample data for demonstration only.</strong> These are
            not real incidents at NMIET. They show what the map looks like once reports come in.
            Switch off to see live reports.
          </span>
        </p>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          {data ? (
            <SatelliteMap
              data={data}
              fresh={fresh}
              empty={
                empty ? (
                  <>
                    <p className="font-medium">No live reports yet</p>
                    <p className="mt-1 text-white/75">
                      Open the pilot link on any phone and report a dog. It appears here within 5
                      seconds.
                    </p>
                  </>
                ) : undefined
              }
            />
          ) : (
            <Skeleton className="aspect-[3/5] w-full rounded-xl" />
          )}
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-7">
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

          <section aria-labelledby="pilot-link" className="rounded-xl border bg-card p-5">
            <h2 id="pilot-link" className="font-semibold">
              Report from your phone
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Anyone on campus can use this link. No name or phone number is asked.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-md border bg-muted/50 px-3 py-2 font-mono text-xs">
                {link}
              </code>
              <button
                type="button"
                onClick={copy}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {copied ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5" aria-hidden="true" />
                )}
                {copied ? "Copied" : "Copy"}
              </button>
              <a
                href="/?campus=nmiet"
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                Open
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
