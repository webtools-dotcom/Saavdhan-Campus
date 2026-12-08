"use client";

import type { CampusRepeatDog, ZoneActivity } from "@/lib/campus/activity";
import type { LogEntry } from "@/lib/campus/dashboard";
import { ZONES } from "@/lib/campus/zones";
import { Compass, DogRoute, MapLegend, ZoneBuilding } from "./campus-map-parts";
import { GLOW, H, ROADS, toneOf, W, xy } from "./campus-plan";
import { useMotion } from "./use-motion";

/** Site plan of the campus: activity as heat over each building, repeat dogs traced along. */
export function CampusMap({
  zones,
  dogs,
  logbook,
}: {
  zones: ZoneActivity[];
  dogs: CampusRepeatDog[];
  logbook: LogEntry[];
}) {
  const animate = useMotion();
  const activity = new Map(zones.map((z) => [z.zone, z]));
  const zoneOf = new Map(logbook.map((e) => [e.id, e.zone]));
  const danger = dogs.filter((d) => d.bites + d.aggressive > 0);
  const top = zones[0];

  return (
    <figure className="flex h-full flex-col overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b px-5 py-4">
        <div>
          <h2 className="font-semibold">Campus map</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Last 30 days. Glow and badge show reports per building.
          </p>
        </div>
        <ul className="flex flex-wrap gap-2 sm:max-w-md sm:justify-end">
          {danger.map((d) => (
            <li
              key={d.reportIds.join()}
              className={`rounded-md border px-2 py-1 font-mono text-[11px] font-medium ${d.unresolved ? "border-destructive/40 bg-destructive/10 text-destructive" : "text-muted-foreground"}`}
            >
              Dog near {d.area} · {d.reportIds.length} reports ·{" "}
              {d.unresolved ? "still on campus" : "moved to shelter"}
            </li>
          ))}
        </ul>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="my-auto h-auto w-full"
        role="img"
        aria-label={`Campus map. ${top ? `${top.name} has the most activity.` : ""} ${danger.map((d) => `One dog is linked to ${d.reportIds.length} reports around ${d.area}.`).join(" ")}`}
      >
        <defs>
          <pattern id="campus-dots" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.9" className="fill-foreground/10" />
          </pattern>
          {Object.entries(GLOW).map(([tone, colour]) => (
            <radialGradient key={tone} id={`glow-${tone}`}>
              <stop offset="0%" style={{ stopColor: colour, stopOpacity: 0.45 }} />
              <stop offset="100%" style={{ stopColor: colour, stopOpacity: 0 }} />
            </radialGradient>
          ))}
        </defs>

        {/* Ground, boundary wall with a gap for the main gate. */}
        <rect x="20" y="20" width={W - 40} height="508" rx="14" fill="url(#campus-dots)" />
        <path
          d="M240 528 H34 a14 14 0 0 1 -14 -14 V34 a14 14 0 0 1 14 -14 H486 a14 14 0 0 1 14 14 V514 a14 14 0 0 1 -14 14 H280"
          className="fill-none stroke-foreground/25"
          strokeWidth="2"
        />

        {/* Roads, then a dashed centre line. */}
        <g className="fill-none stroke-muted" strokeWidth="12" strokeLinecap="round">
          {ROADS.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        <g className="fill-none stroke-foreground/15" strokeWidth="1" strokeDasharray="4 6">
          {ROADS.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>

        {/* Heat: a soft glow under every building with reports. */}
        {ZONES.map((z) => {
          const a = activity.get(z.id);
          const tone = toneOf(a);
          if (tone === "none" || !a) return null;
          const [x, y] = xy(z.x, z.y);
          return (
            <circle
              key={z.id}
              cx={x}
              cy={y}
              r={Math.min(36 + a.score * 2, 80)}
              fill={`url(#glow-${tone})`}
            />
          );
        })}

        {/* Each repeat dog: its reports joined, with a marker walking the route. */}
        {danger.map((d) => (
          <DogRoute key={d.reportIds.join()} dog={d} zoneOf={zoneOf} animate={animate} />
        ))}

        {/* Buildings, high-risk outlines, report badges and labels. */}
        {ZONES.map((z) => (
          <ZoneBuilding key={z.id} zone={z} activity={activity.get(z.id)} />
        ))}

        <Compass />
      </svg>
      <MapLegend />
    </figure>
  );
}
