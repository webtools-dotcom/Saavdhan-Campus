"use client";

import type { ZoneActivity } from "@/lib/campus/activity";
import type { CampusDashboard } from "@/lib/campus/dashboard";
import { NMIET, NMIET_ZONES, mapView, project } from "@/lib/campus/nmiet";
import { ZONES } from "@/lib/campus/zones";
import { useMotion } from "./use-motion";

const VIEW = mapView(NMIET.bounds, NMIET.zoom);
const TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile";

/**
 * A zone's point relative to the map box (world pixels run to ~50 million, past what SVG draws
 * precisely), and as a percentage of the box for the HTML pins.
 */
const place = (lat: number, lng: number) => {
  const p = project(lat, lng, NMIET.zoom);
  const x = p.x - VIEW.x;
  const y = p.y - VIEW.y;
  return { x, y, left: (x / VIEW.w) * 100, top: (y / VIEW.h) * 100 };
};

type Tone = "bite" | "aggressive" | "sighting" | "none";
const toneOf = (a: ZoneActivity | undefined): Tone =>
  a?.bites ? "bite" : a?.aggressive ? "aggressive" : a?.sightings ? "sighting" : "none";
const DOT: Record<Tone, string> = {
  bite: "bg-destructive",
  aggressive: "bg-amber-500",
  sighting: "bg-primary",
  none: "bg-white/85",
};
const GLOW = {
  bite: "var(--destructive)",
  aggressive: "var(--color-amber-500)",
  sighting: "var(--primary)",
} as const;

/** Satellite view of the real NMIET campus with live report heat, pins and repeat-dog routes. */
export function SatelliteMap({
  data,
  fresh,
  empty,
}: {
  data: CampusDashboard;
  fresh: ReadonlySet<string>;
  empty?: React.ReactNode;
}) {
  const animate = useMotion();
  const activity = new Map(data.zones.map((z) => [z.zone, z]));
  const zoneOf = new Map(data.logbook.map((e) => [e.id, e.zone]));
  const freshZones = new Set(data.logbook.filter((e) => fresh.has(e.id)).map((e) => e.zone));
  const danger = data.repeatDogs.filter((d) => d.bites + d.aggressive > 0);

  return (
    <div
      className="relative overflow-hidden rounded-xl border bg-muted"
      style={{ aspectRatio: `${VIEW.w} / ${VIEW.h}` }}
    >
      <svg
        viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
        className="absolute inset-0 size-full"
        role="img"
        aria-label={`Satellite map of ${NMIET.name} with ${data.logbook.length} reports in the log.`}
      >
        <defs>
          {Object.entries(GLOW).map(([tone, colour]) => (
            <radialGradient key={tone} id={`sat-glow-${tone}`}>
              <stop offset="0%" style={{ stopColor: colour, stopOpacity: 0.6 }} />
              <stop offset="100%" style={{ stopColor: colour, stopOpacity: 0 }} />
            </radialGradient>
          ))}
        </defs>
        {VIEW.tiles.map((t) => (
          <image
            key={`${t.x}-${t.y}`}
            href={`${TILE_URL}/${NMIET.zoom}/${t.y}/${t.x}`}
            x={t.x * 256 - VIEW.x}
            y={t.y * 256 - VIEW.y}
            width="256.6"
            height="256.6"
          />
        ))}
        {/* A light shade keeps pins readable on bright rooftops. */}
        <rect width={VIEW.w} height={VIEW.h} fill="black" opacity="0.22" />

        {ZONES.map((z) => {
          const a = activity.get(z.id);
          const tone = toneOf(a);
          if (tone === "none" || !a) return null;
          const p = place(NMIET_ZONES[z.id].lat, NMIET_ZONES[z.id].lng);
          return (
            <circle
              key={z.id}
              cx={p.x}
              cy={p.y}
              r={Math.min(35 + a.score * 3, 85)}
              fill={`url(#sat-glow-${tone})`}
            />
          );
        })}

        {danger.map((d) => {
          const pts = [
            ...new Set(d.reportIds.map((id) => zoneOf.get(id)).filter((z) => z !== undefined)),
          ].map((z) => place(NMIET_ZONES[z].lat, NMIET_ZONES[z].lng));
          if (pts.length < 2) return null;
          const path = pts.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
          return (
            <g key={d.reportIds.join()} className="fill-none">
              <path d={path} stroke="white" strokeOpacity="0.35" strokeWidth="7" />
              <path
                d={path}
                className="stroke-destructive"
                strokeWidth="2.5"
                strokeDasharray="7 5"
                strokeLinecap="round"
              />
              {animate && d.unresolved && (
                <circle r="5.5" className="fill-destructive" stroke="white" strokeWidth="2">
                  <animateMotion
                    dur="6s"
                    repeatCount="indefinite"
                    path={path}
                    keyPoints="0;1;0"
                    keyTimes="0;0.5;1"
                    calcMode="linear"
                  />
                </circle>
              )}
            </g>
          );
        })}
      </svg>

      {ZONES.map((z) => {
        const n = NMIET_ZONES[z.id];
        const a = activity.get(z.id);
        const tone = toneOf(a);
        const total = a ? a.bites + a.aggressive + a.sightings : 0;
        const isNew = freshZones.has(z.id);
        const p = place(n.lat, n.lng);
        return (
          <div
            key={z.id}
            className="absolute flex -translate-x-1/2 -translate-y-1.5 flex-col items-center"
            style={{ left: `${p.left}%`, top: `${p.top}%` }}
            title={`${n.label}: ${a?.bites ?? 0} bites, ${a?.aggressive ?? 0} aggressive, ${a?.sightings ?? 0} sightings in 30 days`}
          >
            <span className="relative flex size-3.5">
              {(tone === "bite" || isNew) && (
                <span
                  className={`absolute inline-flex size-full rounded-full opacity-75 motion-safe:animate-ping ${DOT[tone]}`}
                />
              )}
              <span
                className={`relative inline-flex size-3.5 rounded-full shadow ring-2 ring-white ${DOT[tone]}`}
              />
              {total > 0 && (
                <span className="absolute -top-2.5 -right-3.5 min-w-4 rounded-full bg-white px-1 text-center font-mono text-[10px] leading-4 font-semibold text-black shadow">
                  {total}
                </span>
              )}
            </span>
            <span className="mt-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap text-white backdrop-blur-sm sm:text-[11px]">
              {n.label}
              {isNew && <span className="ml-1 text-primary">· new</span>}
            </span>
          </div>
        );
      })}

      {empty && (
        <div className="absolute inset-x-3 bottom-9 rounded-lg border border-white/15 bg-black/70 p-3 text-sm text-white backdrop-blur-md sm:inset-x-6 sm:p-4">
          {empty}
        </div>
      )}
      <p className="absolute right-1.5 bottom-1 text-[9px] text-white/80">
        Imagery © Esri, Maxar, Earthstar Geographics
      </p>
    </div>
  );
}
