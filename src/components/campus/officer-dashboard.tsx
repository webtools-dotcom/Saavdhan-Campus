"use client";

import { Siren } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { OfficerAction } from "@/lib/campus/actions";
import { Skeleton } from "@/components/ui/skeleton";
import type { CampusDashboard } from "@/lib/campus/dashboard";
import { AdherencePanel } from "./adherence-panel";
import { CampusMap } from "./campus-map";
import { CompliancePanel } from "./compliance-panel";
import { KpiStrip } from "./kpi-strip";
import { Logbook } from "./logbook";
import { OfficerActions, sendOfficerAction } from "./officer-actions";

const POLL_MS = 5_000;

/** The nodal officer's live view: refreshes every 5 s so reports from any phone appear here. */
export function OfficerDashboard() {
  const [data, setData] = useState<CampusDashboard | null>(null);
  const [error, setError] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const seen = useRef<Set<string> | null>(null);
  const [pin, setPin] = useState<string | null>(null);
  // When the last officer action landed; older poll responses are dropped so the view never
  // jumps back to the state before the action.
  const lastAction = useRef(0);
  const [message, setMessage] = useState("");

  const act = useCallback(
    (action: OfficerAction, done: string) => {
      if (!pin) return;
      setMessage("Saving…");
      sendOfficerAction(pin, action).then(
        (next) => {
          lastAction.current = Date.now();
          setData(next);
          setMessage(done);
        },
        (err: unknown) => {
          const text = err instanceof Error ? err.message : "That could not be saved.";
          if (text === "Wrong PIN.") setPin(null);
          setMessage(text);
        },
      );
    },
    [pin],
  );
  const onAct = pin ? act : undefined;

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const started = Date.now();
      try {
        const res = await fetch("/api/campus", { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const next = (await res.json()) as CampusDashboard;
        if (cancelled || started < lastAction.current) return;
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-xs tracking-[0.14em] text-primary uppercase">
            Nodal officer desk
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {data?.config.campusName ?? "Campus"}
          </h1>
          {data?.config.nodalOfficer && (
            <p className="mt-1.5 text-sm text-muted-foreground">
              Nodal officer: {data.config.nodalOfficer.name}, {data.config.nodalOfficer.designation}
            </p>
          )}
        </div>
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
      </header>

      {!data ? (
        <div aria-busy="true" aria-label="Loading the campus dashboard">
          <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border lg:grid-cols-4">
            {[0, 1, 2, 3].map((k) => (
              <Skeleton key={k} className="h-32 rounded-none" />
            ))}
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-[480px] lg:col-span-5" />
            <Skeleton className="h-[480px] lg:col-span-7" />
          </div>
        </div>
      ) : (
        <>
          <KpiStrip data={data} />
          <OfficerActions
            pin={pin}
            onPin={(p) => {
              setPin(p);
              setMessage(p ? "Unlocked. Actions are checked against the PIN when you save." : "");
            }}
            onAct={onAct}
            message={message}
          />
          {top && (
            <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-destructive/30 bg-destructive/[0.06] p-4 sm:p-5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-destructive/15 text-destructive">
                <Siren className="size-5" aria-hidden="true" />
              </span>
              <p className="min-w-0 flex-1 text-sm leading-relaxed">
                <strong className="font-semibold">Act first:</strong> one{" "}
                {top.sterilised === false ? "unsterilised " : ""}dog is linked to{" "}
                {top.reportIds.length} reports around {top.area} ({top.bites} bites,{" "}
                {top.aggressive} aggressive) and is still on campus. The Supreme Court order
                requires it to be moved to a shelter, not released here.
              </p>
              {pin && (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() =>
                    act(
                      {
                        action: "dog_outcome",
                        incidentIds: top.reportIds,
                        outcome: "moved_to_shelter",
                      },
                      `Dog marked as moved to a shelter on ${top.reportIds.length} reports.`,
                    )
                  }
                >
                  Mark moved to shelter
                </Button>
              )}
            </div>
          )}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
              <CampusMap zones={data.zones} dogs={data.repeatDogs} logbook={data.logbook} />
            </div>
            <div className="min-w-0 lg:col-span-7">
              <CompliancePanel checks={data.checks} />
            </div>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-4">
              <AdherencePanel data={data.adherence} onAct={onAct} />
            </div>
            <div className="min-w-0 lg:col-span-8">
              <Logbook entries={data.logbook} now={data.now} fresh={fresh} onAct={onAct} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
