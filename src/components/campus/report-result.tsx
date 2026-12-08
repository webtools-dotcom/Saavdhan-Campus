"use client";

import { CalendarPlus, Phone, ScanText, ShieldAlert, Siren, TriangleAlert } from "lucide-react";
import { useEffect, useRef } from "react";
import { buttonVariants } from "@/components/ui/button";
import type { ReportResponse } from "@/lib/campus/contracts";
import { NMIET_ZONES } from "@/lib/campus/nmiet";
import type { CampusId } from "@/lib/campus/types";
import { zoneById } from "@/lib/campus/zones";
import { buildIcs, formatDay, urgencyHeadline } from "@/lib/saavdhan/present";

const LANGUAGE = { en: "English", hi: "Hindi", mr: "Marathi" } as const;
const CATEGORY_TONE = {
  I: "border-border bg-muted text-muted-foreground",
  II: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  III: "border-destructive/40 bg-destructive/10 text-destructive",
} as const;
const KIND_LABEL = {
  bite: "Bite logged",
  aggressive: "Aggressive dog logged",
  sighting: "Sighting logged",
} as const;

export function ReportResult({
  result,
  campus = "demo",
}: {
  result: ReportResponse;
  campus?: CampusId;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  // Move focus to the result so screen-reader and keyboard users land on it.
  useEffect(() => heading.current?.focus({ preventScroll: true }), [result]);

  const care = result.care;
  const icsHref = care?.schedule
    ? `data:text/calendar;charset=utf-8,${encodeURIComponent(buildIcs(care.schedule))}`
    : null;

  return (
    <section
      aria-labelledby="result-title"
      className="space-y-6 rounded-xl border bg-card p-5 shadow-[0_1px_2px_oklch(0_0_0/0.04),0_8px_24px_-12px_oklch(0_0_0/0.12)] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
            {KIND_LABEL[result.kind]} ·{" "}
            {campus === "nmiet" ? NMIET_ZONES[result.zone].label : zoneById(result.zone).name}
          </p>
          <h2
            id="result-title"
            ref={heading}
            tabIndex={-1}
            className="mt-2 text-2xl font-semibold tracking-tight text-balance outline-none"
          >
            {care
              ? urgencyHeadline(care.assessment)
              : "Thank you. The nodal officer has been alerted."}
          </h2>
        </div>
        {care && (
          <span
            className={`shrink-0 rounded-md border px-2.5 py-1 font-mono text-xs font-medium ${CATEGORY_TONE[care.assessment.category]}`}
          >
            Category {care.assessment.category}
          </span>
        )}
      </div>

      {result.sameDogReports > 0 && (
        <div
          role="note"
          className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4"
        >
          <TriangleAlert className="mt-1 size-5 shrink-0 text-destructive" aria-hidden="true" />
          <div>
            <p className="font-semibold text-destructive">
              This dog may already have {result.sameDogReports} earlier report
              {result.sameDogReports === 1 ? "" : "s"} on campus.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Matched on its description, where and when it was seen. The nodal officer sees the
              link and can have it moved to a shelter.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 rounded-lg border border-dashed bg-muted/40 px-4 py-3.5">
        <div>
          <p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
            Your case number
          </p>
          <p className="mt-1 font-mono text-3xl font-semibold tracking-wider">{result.caseRef}</p>
        </div>
        <p className="max-w-56 text-xs text-muted-foreground sm:text-right">
          {care
            ? "Show it at the clinic so your doses are tracked."
            : "Quote it if the dog is seen again."}
        </p>
      </div>

      {care?.schedule && (
        <div>
          <h3 className="text-sm font-medium">Vaccine visits</h3>
          <ol className="mt-3 grid grid-cols-2 gap-x-4 gap-y-5 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none">
            {care.schedule.doses.map((d) => (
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
          {care.schedule.immunoglobulinBy && (
            <p className="mt-3 flex items-start gap-2 text-sm">
              <Siren className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
              Immunoglobulin with the first dose, and never later than{" "}
              {formatDay(care.schedule.immunoglobulinBy)}.
            </p>
          )}
          {icsHref && (
            <a
              href={icsHref}
              download="rabies-vaccine-reminders.ics"
              className={buttonVariants({ variant: "outline", size: "sm", className: "mt-3" })}
            >
              <CalendarPlus className="size-4" aria-hidden="true" />
              Add reminders to my calendar
            </a>
          )}
        </div>
      )}

      <div>
        <h3 className="text-sm font-medium">What to do now</h3>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm">
          {result.explanation.nextSteps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        {result.explanation.summary && (
          <p className="mt-3 text-sm text-muted-foreground">{result.explanation.summary}</p>
        )}
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <ScanText className="size-3.5 shrink-0" aria-hidden="true" />
          {result.explanation.source === "gemini"
            ? `Understood and explained by Gemini in ${LANGUAGE[result.explanation.language]}. Category and dates come from tested rules based on India's national rabies guidelines.`
            : "Standard steps from India's national rabies guidelines."}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <a href="tel:15400" className={buttonVariants({ variant: "secondary", size: "sm" })}>
          <Phone className="size-4" aria-hidden="true" />
          Rabies helpline 15400
        </a>
        <a href="tel:112" className={buttonVariants({ variant: "secondary", size: "sm" })}>
          <ShieldAlert className="size-4" aria-hidden="true" />
          Emergency 112
        </a>
      </div>

      {result.agent && (
        <p className="border-t pt-3 font-mono text-[11px] text-muted-foreground">
          Agent: {result.agent.steps.map((s) => s.tool).join(" → ")} · {result.agent.turns} turns ·{" "}
          {(result.agent.latencyMs / 1000).toFixed(1)} s ·{" "}
          {result.agent.promptTokens.toLocaleString("en-IN")} tokens in
        </p>
      )}
    </section>
  );
}
