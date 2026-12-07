"use client";

import { useSyncExternalStore } from "react";
import type { CampusRepeatDog, ZoneActivity } from "@/lib/campus/activity";
import type { LogEntry } from "@/lib/campus/dashboard";
import { type ZoneId, ZONES, zoneById } from "@/lib/campus/zones";

const W = 520;
const H = 560;
/** Metres (x east, y north) to SVG coordinates; 1 SVG unit is 1 metre. */
const xy = (x: number, y: number): [number, number] => [W / 2 + x, H / 2 - y];

/** Drawn footprint of each zone, in metres, centred on the zone's point. */
interface Shape {
  w: number;
  h: number;
  rx?: number;
  kind?: "track" | "parking" | "blocks" | "gate";
  labelAbove?: boolean;
}
const SHAPES: Record<ZoneId, Shape> = {
  main_gate: { w: 34, h: 16, kind: "gate", labelAbove: true },
  parking: { w: 96, h: 54, kind: "parking" },
  admin_block: { w: 120, h: 36 },
  academic_a: { w: 110, h: 56 },
  academic_b: { w: 110, h: 56 },
  library: { w: 64, h: 64, rx: 12 },
  canteen: { w: 84, h: 44 },
  sports_ground: { w: 84, h: 130, rx: 42, kind: "track" },
  boys_hostel: { w: 104, h: 44, kind: "blocks", labelAbove: true },
  girls_hostel: { w: 104, h: 44, kind: "blocks", labelAbove: true },
};

/** Roads under the buildings: a north–south spine from the gate with side roads. */
const ROADS = [
  "M260 528 V120",
  "M140 120 H420",
  "M140 92 V120",
  "M400 92 V120",
  "M410 168 V120",
  "M130 360 H390",
  "M130 338 V360",
  "M390 338 V360",
  "M158 470 H260",
  "M142 170 H260",
  "M260 190 H368",
];

type Tone = "bite" | "aggressive" | "sighting" | "none";
const toneOf = (a: ZoneActivity | undefined): Tone =>
  a?.bites ? "bite" : a?.aggressive ? "aggressive" : a?.sightings ? "sighting" : "none";
const BUILDING: Record<Tone, string> = {
  bite: "fill-destructive/20 stroke-destructive/70",
  aggressive: "fill-amber-500/20 stroke-amber-500/70",
  sighting: "fill-primary/15 stroke-primary/50",
  none: "fill-card stroke-foreground/20",
};
const BADGE: Record<Tone, string> = {
  bite: "fill-destructive",
  aggressive: "fill-amber-500",
  sighting: "fill-primary",
  none: "fill-muted",
};
const GLOW: Record<Exclude<Tone, "none">, string> = {
  bite: "var(--destructive)",
  aggressive: "var(--color-amber-500)",
  sighting: "var(--primary)",
};

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const m = typeof window.matchMedia === "function" ? window.matchMedia(REDUCED) : null;
  m?.addEventListener("change", cb);
  return () => m?.removeEventListener("change", cb);
};
const motionOk = () =>
  typeof window.matchMedia === "function" && !window.matchMedia(REDUCED).matches;

function Footprint({ shape, x, y, tone }: { shape: Shape; x: number; y: number; tone: Tone }) {
  const { w, h, rx = 4, kind } = shape;
  const left = x - w / 2;
  const top = y - h / 2;
  const cls = `${BUILDING[tone]} transition-colors`;
  if (kind === "blocks") {
    return (
      <g className={cls} strokeWidth="1.5">
        <rect x={left} y={top} width={w} height={18} rx={3} />
        <rect x={left} y={top + h - 18} width={w} height={18} rx={3} />
      </g>
    );
  }
  if (kind === "gate") {
    return (
      <g className={cls} strokeWidth="1.5">
        <rect x={left} y={top} width={w} height={h} rx={3} />
        <rect x={x - 26} y={520} width={6} height={16} rx={1} />
        <rect x={x + 20} y={520} width={6} height={16} rx={1} />
      </g>
    );
  }
  return (
    <g>
      <rect x={left} y={top} width={w} height={h} rx={rx} className={cls} strokeWidth="1.5" />
      {kind === "track" && (
        <rect
          x={left + 12}
          y={top + 12}
          width={w - 24}
          height={h - 24}
          rx={rx - 12}
          className="fill-none stroke-foreground/15"
          strokeWidth="1"
        />
      )}
      {kind === "parking" &&
        Array.from({ length: 7 }, (_, i) => (
          <line
            key={i}
            x1={left + 12 + i * 12}
            x2={left + 12 + i * 12}
            y1={top + 6}
            y2={top + 20}
            className="stroke-foreground/20"
            strokeWidth="1"
          />
        ))}
    </g>
  );
}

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
  const animate = useSyncExternalStore(subscribe, motionOk, () => false);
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
        {danger.map((d) => (
          <span
            key={d.reportIds.join()}
            className={`rounded-md border px-2 py-1 font-mono text-[11px] font-medium ${d.unresolved ? "border-destructive/40 bg-destructive/10 text-destructive" : "text-muted-foreground"}`}
          >
            1 dog · {d.reportIds.length} reports ·{" "}
            {d.unresolved ? "still on campus" : "moved to shelter"}
          </span>
        ))}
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
        {danger.map((d) => {
          const pts = [
            ...new Set(d.reportIds.map((id) => zoneOf.get(id)).filter((z) => z !== undefined)),
          ].map((z) => xy(zoneById(z).x, zoneById(z).y));
          if (pts.length === 0) return null;
          const path = pts.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ");
          const stroke = d.unresolved ? "stroke-destructive" : "stroke-muted-foreground";
          return (
            <g key={d.reportIds.join()} className="fill-none">
              <path d={path} className={`${stroke} opacity-20`} strokeWidth="10" />
              <path d={path} className={stroke} strokeWidth="1.75" strokeDasharray="5 4" />
              {animate && d.unresolved && pts.length > 1 && (
                <circle r="5" className="fill-destructive stroke-card" strokeWidth="2">
                  <animateMotion
                    dur="5s"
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

        {/* Buildings, high-risk outlines, report badges and labels. */}
        {ZONES.map((z) => {
          const a = activity.get(z.id);
          const tone = toneOf(a);
          const shape = SHAPES[z.id];
          const [x, y] = xy(z.x, z.y);
          const total = a ? a.bites + a.aggressive + a.sightings : 0;
          const labelY = shape.labelAbove ? y - shape.h / 2 - 8 : y + shape.h / 2 + 15;
          // The track's corner is rounded away, so its badge sits lower on the curve.
          const badge = {
            x: x + shape.w / 2 - (shape.kind === "track" ? 6 : 0),
            y: y - shape.h / 2 + (shape.kind === "track" ? 26 : 0),
          };
          return (
            <g key={z.id}>
              <title>
                {`${z.name}: ${a?.bites ?? 0} bites, ${a?.aggressive ?? 0} aggressive, ${a?.sightings ?? 0} sightings in 30 days${z.highRisk ? ". High-risk zone" : ""}`}
              </title>
              {z.highRisk && (
                <rect
                  x={x - shape.w / 2 - 6}
                  y={y - shape.h / 2 - 6}
                  width={shape.w + 12}
                  height={shape.h + 12}
                  rx={(shape.rx ?? 4) + 5}
                  className="fill-none stroke-foreground/35"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
              )}
              {tone === "bite" && (
                <circle
                  cx={x}
                  cy={y}
                  r="10"
                  className="fill-destructive/40 [transform-box:fill-box] [transform-origin:center] motion-safe:animate-ping"
                />
              )}
              <Footprint shape={shape} x={x} y={y} tone={tone} />
              {total > 0 && (
                <g>
                  <circle
                    cx={badge.x}
                    cy={badge.y}
                    r="9"
                    className={`${BADGE[tone]} stroke-card`}
                    strokeWidth="2"
                  />
                  <text
                    x={badge.x}
                    y={badge.y + 3.5}
                    textAnchor="middle"
                    className="fill-white font-mono text-[10px] font-semibold"
                  >
                    {total}
                  </text>
                </g>
              )}
              <text
                x={x}
                y={labelY}
                textAnchor="middle"
                className={`text-[11px] font-medium ${total ? "fill-foreground" : "fill-muted-foreground"}`}
              >
                {z.name}
              </text>
            </g>
          );
        })}

        {/* North arrow and a true 100 m scale bar. */}
        <g className="text-[9px]">
          <circle cx="478" cy="140" r="15" className="fill-card stroke-border" />
          <path d="M478 128 L483 144 L478 140 L473 144 Z" className="fill-foreground/70" />
          <text x="478" y="154" textAnchor="middle" className="fill-muted-foreground font-mono">
            N
          </text>
          <path d="M384 508 V512 H484 V508" className="fill-none stroke-muted-foreground" />
          <text x="434" y="503" textAnchor="middle" className="fill-muted-foreground font-mono">
            100 m
          </text>
        </g>
      </svg>
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1.5 border-t px-5 py-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-destructive" aria-hidden="true" />
          Bites
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-amber-500" aria-hidden="true" />
          Aggressive dog
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-primary/70" aria-hidden="true" />
          Sightings
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-0 w-4 border-t-2 border-dashed border-destructive"
            aria-hidden="true"
          />
          Repeat dog&apos;s route
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-2.5 rounded-[3px] border border-dashed border-foreground/50"
            aria-hidden="true"
          />
          High-risk zone
        </span>
      </figcaption>
    </figure>
  );
}
