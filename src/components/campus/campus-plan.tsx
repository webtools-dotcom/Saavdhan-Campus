/** Campus site-plan geometry and building footprints, drawn in metres. */
import type { ZoneActivity } from "@/lib/campus/activity";
import type { ZoneId } from "@/lib/campus/zones";
export const W = 520;
export const H = 560;
/** Metres (x east, y north) to SVG coordinates; 1 SVG unit is 1 metre. */
export const xy = (x: number, y: number): [number, number] => [W / 2 + x, H / 2 - y];

/** Drawn footprint of each zone, in metres, centred on the zone's point. */
interface Shape {
  w: number;
  h: number;
  rx?: number;
  kind?: "track" | "parking" | "blocks" | "gate";
  labelAbove?: boolean;
}
export const SHAPES: Record<ZoneId, Shape> = {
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
export const ROADS = [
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
export const toneOf = (a: ZoneActivity | undefined): Tone =>
  a?.bites ? "bite" : a?.aggressive ? "aggressive" : a?.sightings ? "sighting" : "none";
const BUILDING: Record<Tone, string> = {
  bite: "fill-destructive/20 stroke-destructive/70",
  aggressive: "fill-amber-500/20 stroke-amber-500/70",
  sighting: "fill-primary/15 stroke-primary/50",
  none: "fill-card stroke-foreground/20",
};
export const BADGE: Record<Tone, string> = {
  bite: "fill-destructive",
  aggressive: "fill-amber-500",
  sighting: "fill-primary",
  none: "fill-muted",
};
export const GLOW: Record<Exclude<Tone, "none">, string> = {
  bite: "var(--destructive)",
  aggressive: "var(--color-amber-500)",
  sighting: "var(--primary)",
};

export function Footprint({
  shape,
  x,
  y,
  tone,
}: {
  shape: Shape;
  x: number;
  y: number;
  tone: Tone;
}) {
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
