"use client";

import { FlaskConical } from "lucide-react";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { NMIET } from "@/lib/campus/nmiet";
import { LiveStatus } from "./live-status";
import { PilotFeed, PilotStats, SampleSwitch } from "./pilot-parts";
import { PilotLink } from "./pilot-link";
import { SatelliteMap } from "./satellite-map";
import { useCampusPoll } from "./use-campus-poll";

/** Live pilot at NMIET: real reports on the real campus, or clearly labelled sample data. */
export function NmietPilot() {
  const [sample, setSample] = useState(false);
  const { data, error, fresh } = useCampusPoll(
    `/api/campus?campus=nmiet${sample ? "&sample=1" : ""}`,
  );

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
          <LiveStatus error={error} />
          <SampleSwitch sample={sample} onToggle={() => setSample((v) => !v)} />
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
          <PilotStats data={data} />

          <PilotFeed data={data} fresh={fresh} sample={sample} />

          <PilotLink />
        </div>
      </div>
    </div>
  );
}
