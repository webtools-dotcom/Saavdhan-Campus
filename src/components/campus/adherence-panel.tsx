import { Syringe } from "lucide-react";
import type { Adherence } from "@/lib/campus/activity";
import { formatDay } from "@/lib/saavdhan/present";

/** Vaccine courses of bitten students: the 49% national drop-out, made visible per case. */
export function AdherencePanel({ data }: { data: Adherence }) {
  return (
    <section aria-labelledby="adherence-title" className="rounded-xl border bg-card p-5">
      <h2 id="adherence-title" className="flex items-center gap-2 text-lg font-semibold">
        <Syringe className="size-5 text-primary" aria-hidden="true" />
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
              className="flex justify-between rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm"
            >
              <span className="font-mono">{m.caseRef}</span>
              <span>
                Visit {m.visit} · {m.daysLate} day{m.daysLate === 1 ? "" : "s"} late
              </span>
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
              className="flex justify-between rounded-md border px-3 py-2 text-sm"
            >
              <span className="font-mono">{d.caseRef}</span>
              <span>
                Visit {d.visit} · {formatDay(d.date)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
