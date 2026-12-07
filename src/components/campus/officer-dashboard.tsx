"use client";

import { ArrowLeft, Radio } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { OfficerAction } from "@/lib/campus/actions";
import { Skeleton } from "@/components/ui/skeleton";
import type { CampusDashboard } from "@/lib/campus/dashboard";
import { AdherencePanel } from "./adherence-panel";
import { CampusMap } from "./campus-map";
import { CompliancePanel } from "./compliance-panel";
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
            <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm">
              <p className="min-w-0 flex-1">
                <strong>Act first:</strong> one {top.sterilised === false ? "unsterilised " : ""}dog
                is linked to {top.reportIds.length} reports around {top.area} ({top.bites} bites,{" "}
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
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <CampusMap zones={data.zones} dogs={data.repeatDogs} logbook={data.logbook} />
            </div>
            <div className="space-y-6 lg:col-span-2">
              <AdherencePanel data={data.adherence} onAct={onAct} />
            </div>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <Logbook entries={data.logbook} now={data.now} fresh={fresh} onAct={onAct} />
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
