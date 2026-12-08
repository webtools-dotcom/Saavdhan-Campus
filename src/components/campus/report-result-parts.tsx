import { CalendarPlus, Siren, TriangleAlert } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { ReportResponse } from "@/lib/campus/contracts";
import { buildIcs, formatDay } from "@/lib/saavdhan/present";

type Schedule = NonNullable<NonNullable<ReportResponse["care"]>["schedule"]>;

/** Campus memory: this dog already has earlier reports here. Shown before anything else. */
export function SameDogWarning({ count }: { count: number }) {
  return (
    <div
      role="note"
      className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4"
    >
      <TriangleAlert className="mt-1 size-5 shrink-0 text-destructive" aria-hidden="true" />
      <div>
        <p className="font-semibold text-destructive">
          This dog may already have {count} earlier report
          {count === 1 ? "" : "s"} on campus.
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Matched on its description, where and when it was seen. The nodal officer sees the link
          and can have it moved to a shelter.
        </p>
      </div>
    </div>
  );
}

/** Vaccine visit dates, the immunoglobulin deadline and a calendar file with reminders. */
export function VaccineVisits({ schedule }: { schedule: Schedule }) {
  const icsHref = `data:text/calendar;charset=utf-8,${encodeURIComponent(buildIcs(schedule))}`;
  return (
    <div>
      <h3 className="text-sm font-medium">Vaccine visits</h3>
      <ol className="mt-3 grid grid-cols-2 gap-x-4 gap-y-5 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none">
        {schedule.doses.map((d) => (
          <li
            key={d.visit}
            className={`border-t-2 pt-2.5 ${d.day === 0 ? "border-primary" : "border-border"}`}
          >
            <p className="font-mono text-[11px] text-muted-foreground uppercase">Day {d.day}</p>
            <p className="mt-0.5 font-semibold tabular-nums">
              {d.day === 0 ? "Today" : formatDay(d.date)}
            </p>
            <p className="text-xs text-muted-foreground">Visit {d.visit}</p>
          </li>
        ))}
      </ol>
      {schedule.immunoglobulinBy && (
        <p className="mt-3 flex items-start gap-2 text-sm">
          <Siren className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
          Immunoglobulin with the first dose, and never later than{" "}
          {formatDay(schedule.immunoglobulinBy)}.
        </p>
      )}
      <a
        href={icsHref}
        download="rabies-vaccine-reminders.ics"
        className={buttonVariants({ variant: "outline", size: "sm", className: "mt-3" })}
      >
        <CalendarPlus className="size-4" aria-hidden="true" />
        Add reminders to my calendar
      </a>
    </div>
  );
}
