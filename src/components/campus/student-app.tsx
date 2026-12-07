"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { ReportResponse } from "@/lib/campus/contracts";
import { ReportPanel } from "./report-panel";
import { ReportResult } from "./report-result";
import { WashTimer } from "./wash-timer";

export function StudentApp() {
  const [result, setResult] = useState<ReportResponse | null>(null);
  const bitten = result?.care && result.care.assessment.category !== "I";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <header>
        <p className="text-sm font-medium text-primary">Campus dog-bite safety desk</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">
          Bitten, chased or saw a dog on campus? Report it in your language.
        </h1>
        <p className="mt-4 text-base text-muted-foreground sm:text-lg">
          You get first aid, your vaccine dates and a case number in seconds. Your college&apos;s
          nodal officer sees the report live and can act on the dog before it bites again.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Since December 2025, UGC and AICTE require every college to run a reporting system for dog
          bites, following the Supreme Court order of 7 November 2025.
        </p>
      </header>

      <section aria-labelledby="report-title" className="mt-8 rounded-xl border bg-card p-5">
        <h2 id="report-title" className="mb-4 text-xl font-semibold">
          Report an incident
        </h2>
        <ReportPanel onResult={setResult} />
      </section>

      {result && (
        <div className="mt-6 space-y-6">
          {bitten && <WashTimer />}
          <ReportResult result={result} />
        </div>
      )}

      <Link
        href="/officer"
        className="mt-10 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        Nodal officer dashboard
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
