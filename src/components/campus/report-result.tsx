"use client";

import { CalendarPlus, Phone, ShieldAlert, Siren, Sparkles, TriangleAlert } from "lucide-react";
import { useEffect, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { ReportResponse } from "@/lib/campus/contracts";
import { zoneById } from "@/lib/campus/zones";
import { buildIcs, formatDay, urgencyHeadline } from "@/lib/saavdhan/present";

const LANGUAGE = { en: "English", hi: "Hindi", mr: "Marathi" } as const;
const KIND_LABEL = {
  bite: "Bite logged",
  aggressive: "Aggressive dog logged",
  sighting: "Sighting logged",
} as const;

export function ReportResult({ result }: { result: ReportResponse }) {
  const heading = useRef<HTMLHeadingElement>(null);
  // Move focus to the result so screen-reader and keyboard users land on it.
  useEffect(() => heading.current?.focus(), [result]);

  const care = result.care;
  const today = result.reportedAt.slice(0, 10);
  const icsHref = care?.schedule
    ? `data:text/calendar;charset=utf-8,${encodeURIComponent(buildIcs(care.schedule))}`
    : null;

  return (
    <section aria-labelledby="result-title" className="space-y-5 rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {KIND_LABEL[result.kind]} · {zoneById(result.zone).name}
          </p>
          <h2
            id="result-title"
            ref={heading}
            tabIndex={-1}
            className="mt-1 text-xl font-semibold outline-none"
          >
            {care
              ? urgencyHeadline(care.assessment)
              : "Thank you. The nodal officer has been alerted."}
          </h2>
        </div>
        {care && (
          <Badge variant={care.assessment.category === "III" ? "destructive" : "secondary"}>
            Category {care.assessment.category}
          </Badge>
        )}
      </div>

      <div className="rounded-lg border bg-muted/40 p-4">
        <p className="text-xs text-muted-foreground">Your case number</p>
        <p className="font-mono text-3xl font-semibold tracking-wider">{result.caseRef}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {care
            ? "Show it at the clinic so your doses are tracked."
            : "Quote it if the dog is seen again."}
        </p>
      </div>

      {care?.schedule && (
        <div>
          <h3 className="text-sm font-medium">Vaccine visits</h3>
          <ol className="mt-2 grid gap-2 sm:grid-cols-2">
            {care.schedule.doses.map((d) => (
              <li
                key={d.visit}
                className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
              >
                <span>
                  Visit {d.visit} <span className="text-muted-foreground">· day {d.day}</span>
                </span>
                <span className="font-medium tabular-nums">
                  {d.date === today ? "Today" : formatDay(d.date)}
                </span>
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

      {result.sameDogReports > 0 && (
        <div
          role="note"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm"
        >
          <p className="flex items-start gap-2 font-medium">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
            This dog may already have {result.sameDogReports} earlier report
            {result.sameDogReports === 1 ? "" : "s"} on campus.
          </p>
          <p className="mt-1 text-muted-foreground">
            The nodal officer sees the link and can ask the municipality to move it to a shelter.
          </p>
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
          <Sparkles className="size-3.5" aria-hidden="true" />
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
        <p className="border-t pt-3 text-xs text-muted-foreground">
          Agent: {result.agent.steps.map((s) => s.tool).join(" → ")} · {result.agent.turns} turns ·{" "}
          {(result.agent.latencyMs / 1000).toFixed(1)} s ·{" "}
          {result.agent.promptTokens.toLocaleString("en-IN")} tokens in
        </p>
      )}
    </section>
  );
}
