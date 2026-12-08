import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { OfficerAction } from "@/lib/campus/actions";
import type { LogEntry } from "@/lib/campus/dashboard";

const KIND = { bite: "Bite", aggressive: "Aggressive", sighting: "Sighting" } as const;
const OUTCOME = {
  pending: "Pending",
  moved_to_shelter: "Moved to shelter",
  not_found: "Not found",
} as const;

export function timeAgo(iso: string, nowIso: string): string {
  const mins = Math.max(0, Math.round((Date.parse(nowIso) - Date.parse(iso)) / 60_000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

function municipality(
  e: LogEntry,
  nowIso: string,
): { text: string; tone: "ok" | "late" | "wait" | "na" } {
  if (e.kind === "sighting") return { text: "Not required", tone: "na" };
  const reported = Date.parse(e.reportedAt);
  if (e.municipalityNotifiedAt) {
    const hours = (Date.parse(e.municipalityNotifiedAt) - reported) / 3_600_000;
    return hours <= 24
      ? { text: `In ${Math.round(hours)} h`, tone: "ok" }
      : { text: `Late (${Math.round(hours)} h)`, tone: "late" };
  }
  return Date.parse(nowIso) - reported > 24 * 3_600_000
    ? { text: "Overdue", tone: "late" }
    : { text: "Within 24 h", tone: "wait" };
}

/** The UGC-required logbook of every dog encounter, newest first. New rows are highlighted. */
export function Logbook({
  entries,
  now,
  fresh,
  onAct,
}: {
  entries: LogEntry[];
  now: string;
  fresh: ReadonlySet<string>;
  onAct?: ((action: OfficerAction, done: string) => void) | undefined;
}) {
  return (
    <section aria-labelledby="log-title" className="overflow-hidden rounded-xl border bg-card">
      <div className="flex items-baseline justify-between gap-3 border-b px-5 py-4">
        <h2 id="log-title" className="font-semibold">
          Incident logbook
        </h2>
        <p className="font-mono text-xs text-muted-foreground">{entries.length} entries</p>
      </div>
      <div
        className="overflow-x-auto focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        tabIndex={0}
        role="region"
        aria-label="Incident logbook, scrolls sideways"
      >
        <table className="w-full text-sm">
          <caption className="sr-only">Dog incidents on campus, newest first</caption>
          <thead className="bg-muted/40 text-left font-mono text-[11px] tracking-wide text-muted-foreground uppercase">
            <tr>
              <th scope="col" className="px-4 py-2">
                Case
              </th>
              <th scope="col" className="px-4 py-2">
                What
              </th>
              <th scope="col" className="px-4 py-2">
                Where
              </th>
              <th scope="col" className="px-4 py-2">
                When
              </th>
              <th scope="col" className="px-4 py-2">
                Municipality
              </th>
              <th scope="col" className="px-4 py-2">
                Dog
              </th>
              <th scope="col" className="px-4 py-2 text-right">
                Doses
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => {
              const m = municipality(e, now);
              return (
                <tr
                  key={e.id}
                  className={`border-t transition-colors hover:bg-muted/40 motion-reduce:transition-none ${fresh.has(e.id) ? "bg-primary/10" : ""}`}
                >
                  <th
                    scope="row"
                    className="px-4 py-2 text-left font-mono font-medium whitespace-nowrap"
                  >
                    {e.caseRef}
                  </th>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <Badge
                      variant={
                        e.kind === "bite"
                          ? "destructive"
                          : e.kind === "aggressive"
                            ? "secondary"
                            : "outline"
                      }
                    >
                      {KIND[e.kind]}
                      {e.category ? ` · ${e.category}` : ""}
                    </Badge>
                    {e.source === "gemini" && (
                      <span className="ml-1.5 text-xs text-muted-foreground">via Gemini</span>
                    )}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">{e.zoneName}</td>
                  <td className="px-4 py-2 whitespace-nowrap text-muted-foreground">
                    {timeAgo(e.reportedAt, now)}
                  </td>
                  <td
                    className={`px-4 py-2 whitespace-nowrap ${m.tone === "late" ? "font-medium text-destructive" : m.tone === "wait" ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground"}`}
                  >
                    {m.text}
                    {onAct &&
                      (m.tone === "wait" || (m.tone === "late" && !e.municipalityNotifiedAt)) && (
                        <Button
                          size="xs"
                          variant="outline"
                          className="ml-2"
                          aria-label={`Mark ${e.caseRef} as reported to the municipality`}
                          onClick={() =>
                            onAct(
                              { action: "notify_municipality", incidentId: e.id },
                              `${e.caseRef}: municipality notified.`,
                            )
                          }
                        >
                          Notified
                        </Button>
                      )}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    {e.kind === "sighting" ? "—" : OUTCOME[e.dogOutcome]}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums whitespace-nowrap">
                    {e.dosesTotal ? `${e.dosesTaken}/${e.dosesTotal}` : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
