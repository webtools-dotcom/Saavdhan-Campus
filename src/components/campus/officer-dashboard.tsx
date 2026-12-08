"use client";

import { useCallback, useState } from "react";
import type { OfficerAction } from "@/lib/campus/actions";
import { Skeleton } from "@/components/ui/skeleton";
import { ActFirst } from "./act-first";
import { AdherencePanel } from "./adherence-panel";
import { CampusMap } from "./campus-map";
import { CompliancePanel } from "./compliance-panel";
import { KpiStrip } from "./kpi-strip";
import { LiveStatus } from "./live-status";
import { Logbook } from "./logbook";
import { OfficerActions, sendOfficerAction } from "./officer-actions";
import { useCampusPoll } from "./use-campus-poll";

/** The nodal officer's live view: refreshes every 5 s so reports from any phone appear here. */
export function OfficerDashboard() {
  const { data, error, fresh, replace } = useCampusPoll("/api/campus");
  const [pin, setPin] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const act = useCallback(
    (action: OfficerAction, done: string) => {
      if (!pin) return;
      setMessage("Saving…");
      sendOfficerAction(pin, action).then(
        (next) => {
          replace(next);
          setMessage(done);
        },
        (err: unknown) => {
          const text = err instanceof Error ? err.message : "That could not be saved.";
          if (text === "Wrong PIN.") setPin(null);
          setMessage(text);
        },
      );
    },
    [pin, replace],
  );
  const onAct = pin ? act : undefined;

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
        <LiveStatus error={error} />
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
            <ActFirst
              dog={top}
              onShelter={
                pin
                  ? () =>
                      act(
                        {
                          action: "dog_outcome",
                          incidentIds: top.reportIds,
                          outcome: "moved_to_shelter",
                        },
                        `Dog marked as moved to a shelter on ${top.reportIds.length} reports.`,
                      )
                  : undefined
              }
            />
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
