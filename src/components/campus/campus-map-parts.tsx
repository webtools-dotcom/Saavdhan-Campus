"use client";

import type { CampusRepeatDog, ZoneActivity } from "@/lib/campus/activity";
import { type Zone, zoneById, type ZoneId } from "@/lib/campus/zones";
import { BADGE, Footprint, SHAPES, toneOf, xy } from "./campus-plan";

/** One repeat dog: its reports joined into a route, with a marker walking it while it is on campus. */
export function DogRoute({
  dog: d,
  zoneOf,
  animate,
}: {
  dog: CampusRepeatDog;
  zoneOf: Map<string, ZoneId>;
  animate: boolean;
}) {
  const pts = [
    ...new Set(d.reportIds.map((id) => zoneOf.get(id)).filter((z) => z !== undefined)),
  ].map((z) => xy(zoneById(z).x, zoneById(z).y));
  if (pts.length === 0) return null;
  const path = pts.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ");
  const stroke = d.unresolved ? "stroke-destructive" : "stroke-muted-foreground";
  return (
    <g className="fill-none">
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
}

/** A building: high-risk outline, bite pulse, footprint, report badge and label. */
export function ZoneBuilding({ zone: z, activity: a }: { zone: Zone; activity?: ZoneActivity }) {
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
}

/** North arrow and a true 100 m scale bar. */
export function Compass() {
  return (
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
  );
}

/** Key for the map's colours and line styles. */
export function MapLegend() {
  return (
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
        <span className="h-0 w-4 border-t-2 border-dashed border-destructive" aria-hidden="true" />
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
  );
}
