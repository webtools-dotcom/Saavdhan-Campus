import type { CampusRepeatDog, ZoneActivity } from "@/lib/campus/activity";
import type { LogEntry } from "@/lib/campus/dashboard";
import { ZONES, zoneById } from "@/lib/campus/zones";

const W = 520;
const H = 560;
/** Metres (x east, y north) to SVG coordinates. */
const xy = (x: number, y: number): [number, number] => [W / 2 + x, H / 2 - y];

/** Campus zones sized by activity, with each repeat dog's reports joined and called out. */
export function CampusMap({
  zones,
  dogs,
  logbook,
}: {
  zones: ZoneActivity[];
  dogs: CampusRepeatDog[];
  logbook: LogEntry[];
}) {
  const activity = new Map(zones.map((z) => [z.zone, z]));
  const zoneOf = new Map(logbook.map((e) => [e.id, e.zone]));
  const danger = dogs.filter((d) => d.bites + d.aggressive > 0);
  const top = zones[0];

  return (
    <figure className="overflow-hidden rounded-xl border bg-card">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Campus map. ${top ? `${top.name} has the most activity.` : ""} ${danger.map((d) => `One dog is linked to ${d.reportIds.length} reports around ${d.area}.`).join(" ")}`}
      >
        <rect
          x="16"
          y="16"
          width={W - 32}
          height={H - 32}
          rx="24"
          className="fill-muted/40 stroke-border"
          strokeWidth="2"
        />

        {danger.map((d) => {
          const pts = [
            ...new Set(d.reportIds.map((id) => zoneOf.get(id)).filter((z) => z !== undefined)),
          ].map((z) => xy(zoneById(z).x, zoneById(z).y));
          const cx = pts.reduce((s, p) => s + p[0], 0) / Math.max(pts.length, 1);
          const cy = pts.reduce((s, p) => s + p[1], 0) / Math.max(pts.length, 1);
          return (
            <g key={d.reportIds.join()}>
              <polyline
                points={pts.map((p) => p.join(",")).join(" ")}
                className="fill-none stroke-destructive"
                strokeWidth="3"
                strokeDasharray="6 5"
              />
              <circle
                cx={cx}
                cy={cy}
                r="78"
                className="fill-destructive/10 stroke-destructive motion-safe:animate-pulse"
                strokeWidth="2"
                strokeDasharray="6 5"
              />
              <text
                // Keep the ~300 px label inside the map whichever zone the dog is in.
                x={Math.min(Math.max(cx, 170), W - 170)}
                y={Math.max(cy - 86, 40)}
                textAnchor="middle"
                paintOrder="stroke"
                strokeWidth="4"
                className="fill-destructive stroke-card text-[15px] font-semibold"
              >
                1 dog · {d.reportIds.length} reports
                {d.unresolved ? " · still on campus" : " · moved to shelter"}
              </text>
            </g>
          );
        })}

        {ZONES.map((z) => {
          const a = activity.get(z.id);
          const [x, y] = xy(z.x, z.y);
          const r = 16 + Math.min(a?.score ?? 0, 30);
          return (
            <g key={z.id}>
              <circle
                cx={x}
                cy={y}
                r={r}
                className={
                  a?.bites
                    ? "fill-destructive/70"
                    : a?.aggressive
                      ? "fill-amber-500/70"
                      : a?.sightings
                        ? "fill-primary/50"
                        : "fill-muted-foreground/20"
                }
              />
              {z.highRisk && (
                <circle
                  cx={x}
                  cy={y}
                  r={r + 5}
                  className="fill-none stroke-foreground/30"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
              )}
              <text
                x={x}
                y={y + r + 15}
                textAnchor="middle"
                className="fill-foreground text-[12px] font-medium"
              >
                {z.name}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 border-t px-4 py-2.5 text-xs text-muted-foreground">
        <span className="text-destructive">● bites</span>
        <span className="text-amber-600 dark:text-amber-400">● aggressive dog</span>
        <span className="text-primary">● sightings</span>
        <span>◌ high-risk zone · bigger = more reports in 30 days</span>
      </figcaption>
    </figure>
  );
}
