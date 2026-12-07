import { Syringe } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { OfficerAction } from "@/lib/campus/actions";
import type { Adherence } from "@/lib/campus/activity";
import { formatDay } from "@/lib/saavdhan/present";

/** Vaccine courses of bitten students: the 49% national drop-out, made visible per case. */
export function AdherencePanel({
  data,
  onAct,
}: {
  data: Adherence;
  onAct?: ((action: OfficerAction, done: string) => void) | undefined;
}) {
  const taken = (d: { incidentId: string; caseRef: string; visit: number }) =>
    onAct && (
      <Button
        size="xs"
        variant="outline"
        aria-label={`Mark visit ${d.visit} of ${d.caseRef} as taken`}
        onClick={() =>
          onAct(
            { action: "dose_taken", incidentId: d.incidentId, visit: d.visit },
            `${d.caseRef}: visit ${d.visit} marked as taken.`,
          )
        }
      >
        Taken
      </Button>
    );
  return (
    <section aria-labelledby="adherence-title" className="rounded-xl border bg-card p-5">
      <h2 id="adherence-title" className="flex items-center gap-2 font-semibold">
        <Syringe className="size-4 text-muted-foreground" aria-hidden="true" />
        Vaccine courses
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {data.activeCourses} active · {data.completedCourses} of {data.finishedCourses} finished
        courses fully completed. Nationally, about half of people who start the course do not finish
        it.
      </p>

      <h3 className="mt-4 text-sm font-medium text-destructive">
        Missed doses ({data.missed.length})
      </h3>
      {data.missed.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">None.</p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {data.missed.map((m) => (
            <li
              key={`${m.caseRef}-${m.visit}`}
              className="flex items-center justify-between gap-2 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm"
            >
              <span className="font-mono">{m.caseRef}</span>
              <span className="ml-auto">
                Visit {m.visit} · {m.daysLate} day{m.daysLate === 1 ? "" : "s"} late
              </span>
              {taken(m)}
            </li>
          ))}
        </ul>
      )}

      <h3 className="mt-4 text-sm font-medium">
        Due in the next 7 days ({data.dueThisWeek.length})
      </h3>
      {data.dueThisWeek.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">None.</p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {data.dueThisWeek.map((d) => (
            <li
              key={`${d.caseRef}-${d.visit}`}
              className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
            >
              <span className="font-mono">{d.caseRef}</span>
              <span className="ml-auto">
                Visit {d.visit} · {formatDay(d.date)}
              </span>
              {taken(d)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
