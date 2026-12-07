"use client";

import { ArrowRight, EyeOff } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ReportResponse } from "@/lib/campus/contracts";
import { NMIET } from "@/lib/campus/nmiet";
import type { CampusId } from "@/lib/campus/types";
import { ReportPanel } from "./report-panel";
import { ReportResult } from "./report-result";
import { WashTimer } from "./wash-timer";

const STEPS = [
  {
    title: "Gemini reads your words",
    body: "Marathi, Hindi or English, any spelling. It picks out what happened, where, and what the dog looked like.",
  },
  {
    title: "Tested rules set your care",
    body: "Your exposure category and vaccine dates come from India's national rabies guidelines, never from the AI.",
  },
  {
    title: "The nodal officer acts",
    body: "Your report lands live on the officer's desk, linked to earlier reports of the same dog.",
  },
] as const;

export function StudentApp({ campus = "demo" }: { campus?: CampusId }) {
  const [result, setResult] = useState<ReportResponse | null>(null);
  const bitten = result?.care && result.care.assessment.category !== "I";
  const results = useRef<HTMLDivElement>(null);
  // Bring the first-aid timer into view first; the result heading takes focus without scrolling.
  useEffect(() => {
    if (!result) return;
    const smooth = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    results.current?.scrollIntoView?.({ block: "start", behavior: smooth ? "smooth" : "auto" });
  }, [result]);

  return (
    <div className="relative isolate">
      <div
        aria-hidden="true"
        className="bg-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] opacity-50 [mask-image:radial-gradient(ellipse_70%_60%_at_30%_0%,black,transparent)]"
      />
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:py-16">
        <header className="lg:sticky lg:top-24 lg:col-span-5 lg:self-start motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500">
          <p className="font-mono text-xs tracking-[0.14em] text-primary uppercase">
            {campus === "nmiet" ? `${NMIET.name} · live pilot` : "Campus dog-bite safety desk"}
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.4rem] lg:leading-[1.04]">
            Bitten, chased or saw a dog on campus?
          </h1>
          <p className="mt-5 max-w-md text-lg text-pretty text-muted-foreground">
            Report it in your language. You get first aid, your vaccine dates and a case number in
            seconds.
          </p>

          <ol className="mt-10 space-y-6 border-l pl-6">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute top-1 -left-[29.5px] size-2.5 rounded-full border-2 border-background bg-primary ring-1 ring-primary/40"
                />
                <p className="font-mono text-[11px] text-muted-foreground">0{i + 1}</p>
                <p className="mt-0.5 font-medium">{s.title}</p>
                <p className="mt-1 max-w-sm text-sm text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>

          <p className="mt-10 max-w-md border-t pt-4 text-xs leading-relaxed text-muted-foreground">
            Since December 2025, UGC and AICTE require every college to run a reporting system for
            dog bites, following the Supreme Court order of 7 November 2025.
          </p>
          <Link
            href={campus === "nmiet" ? "/officer?campus=nmiet" : "/officer"}
            className="group mt-4 inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Open the officer desk
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </header>

        <div className="min-w-0 space-y-6 lg:col-span-7">
          <section
            aria-labelledby="report-title"
            className="rounded-xl border bg-card shadow-[0_1px_2px_oklch(0_0_0/0.04),0_8px_24px_-12px_oklch(0_0_0/0.12)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4 sm:px-6">
              <h2 id="report-title" className="font-semibold">
                Report an incident
              </h2>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <EyeOff className="size-3.5" aria-hidden="true" />
                No name or phone number needed
              </span>
            </div>
            <div className="p-5 sm:p-6">
              <ReportPanel onResult={setResult} campus={campus} />
            </div>
          </section>

          {result && (
            <div
              key={result.caseRef}
              ref={results}
              className="scroll-mt-20 space-y-6 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-500"
            >
              {bitten && <WashTimer />}
              <ReportResult result={result} campus={campus} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
