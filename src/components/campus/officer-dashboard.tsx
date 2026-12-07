"use client";

import { ArrowLeft, Radio } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { CampusDashboard } from "@/lib/campus/dashboard";
import { AdherencePanel } from "./adherence-panel";
import { CampusMap } from "./campus-map";
import { CompliancePanel } from "./compliance-panel";
import { Logbook } from "./logbook";

const POLL_MS = 5_000;

/** The nodal officer's live view: refreshes every 5 s so reports from any phone appear here. */
export function OfficerDashboard() {
  const [data, setData] = useState<CampusDashboard | null>(null);
  const [error, setError] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/campus", { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const next = (await res.json()) as CampusDashboard;
        if (cancelled) return;
        const ids = next.logbook.map((e) => e.id);
        // Highlight reports that arrived since the first load.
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
  }, []);

  const top = data?.repeatDogs.find((d) => d.bites + d.aggressive > 0 && d.unresolved);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Report an incident
      </Link>
      <header className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-primary">Nodal officer dashboard</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
            {data?.config.campusName ?? "Campus"} · dog-bite safety
          </h1>
          {data?.config.nodalOfficer && (
            <p className="mt-1 text-sm text-muted-foreground">
              Nodal officer: {data.config.nodalOfficer.name}, {data.config.nodalOfficer.designation}
            </p>
          )}
        </div>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground" aria-live="polite">
          <Radio
            className={`size-4 ${error ? "text-destructive" : "text-primary motion-safe:animate-pulse"}`}
            aria-hidden="true"
          />
          {error ? "Connection lost, retrying" : "Live · updates every 5 seconds"}
        </p>
      </header>

      {!data ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      ) : (
        <>
          {top && (
            <p className="mt-6 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm">
              <strong>Act first:</strong> one {top.sterilised === false ? "unsterilised " : ""}dog
              is linked to {top.reportIds.length} reports around {top.area} ({top.bites} bites,{" "}
              {top.aggressive} aggressive) and is still on campus. The Supreme Court order requires
              it to be moved to a shelter, not released here.
            </p>
          )}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <CampusMap zones={data.zones} dogs={data.repeatDogs} logbook={data.logbook} />
            </div>
            <div className="space-y-6 lg:col-span-2">
              <AdherencePanel data={data.adherence} />
            </div>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <Logbook entries={data.logbook} now={data.now} fresh={fresh} />
            </div>
            <div className="lg:col-span-2">
              <CompliancePanel score={data.score} checks={data.checks} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
