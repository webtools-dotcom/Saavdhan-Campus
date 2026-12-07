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
    <figure className="flex h-full flex-col overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b px-5 py-4">
        <div>
          <h2 className="font-semibold">Campus map</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Last 30 days. A bigger circle means more reports.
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
            <circle cx="1" cy="1" r="1" className="fill-border" />
          </pattern>
        </defs>
        <rect
          x="16"
          y="16"
          width={W - 32}
          height={H - 32}
          rx="20"
          className="fill-muted/30 stroke-border"
          strokeWidth="1.5"
        />
        <rect x="16" y="16" width={W - 32} height={H - 32} rx="20" fill="url(#campus-dots)" />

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
                strokeWidth="2"
                strokeDasharray="4 4"
              />
              <circle
                cx={cx}
                cy={cy}
                r="78"
                className="fill-destructive/[0.07] stroke-destructive/60 motion-safe:animate-pulse"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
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
                    ? "fill-destructive/80"
                    : a?.aggressive
                      ? "fill-amber-500/80"
                      : a?.sightings
                        ? "fill-primary/55"
                        : "fill-muted-foreground/15"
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
                className={`text-[12px] font-medium ${a?.score ? "fill-foreground" : "fill-muted-foreground"}`}
              >
                {z.name}
              </text>
            </g>
          );
        })}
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
            className="size-2.5 rounded-full border border-dashed border-foreground/50"
            aria-hidden="true"
          />
          High-risk zone
        </span>
      </figcaption>
    </figure>
  );
}
