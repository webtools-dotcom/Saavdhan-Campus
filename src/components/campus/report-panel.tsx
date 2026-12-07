"use client";

import { Loader2, WifiOff } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { ReportRequest, ReportResponse } from "@/lib/campus/contracts";
import type { Reporter } from "@/lib/campus/types";
import type { DogDescriptor } from "@/lib/dogs/descriptor";
import { type ZoneId, ZONES } from "@/lib/campus/zones";
import { DogPhoto } from "./dog-photo";
import { type FormReport, ReportForm } from "./report-form";

const EXAMPLES = [
  {
    label: "मराठी",
    zone: "canteen",
    text: "कॅन्टीनजवळ एका तपकिरी-काळ्या कुत्र्याने माझ्या पायाला चावा घेतला, रक्त आलं",
  },
  {
    label: "हिंदी",
    zone: "girls_hostel",
    text: "हॉस्टल के गेट पर एक काला-भूरा कुत्ता मेरे पीछे भागा और झपटा, काटा नहीं",
  },
  {
    label: "English",
    zone: "boys_hostel",
    text: "A white dog is sleeping inside the boys hostel corridor again tonight.",
  },
] as const;

const REPORTERS: { value: Reporter; label: string }[] = [
  { value: "student", label: "Student" },
  { value: "staff", label: "Staff" },
  { value: "security", label: "Security" },
  { value: "visitor", label: "Visitor" },
];

const select =
  "mt-1.5 block w-full rounded-md border bg-background px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

type Status = { kind: "idle" } | { kind: "busy" } | { kind: "error"; message: string };

/** Free-text report through Gemini, switching to the offline form when the model is down. */
export function ReportPanel({ onResult }: { onResult: (res: ReportResponse) => void }) {
  const [mode, setMode] = useState<"text" | "form">("text");
  const [text, setText] = useState("");
  const [zone, setZone] = useState<ZoneId>("canteen");
  const [reporter, setReporter] = useState<Reporter>("student");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [offline, setOffline] = useState(false);
  const [dog, setDog] = useState<DogDescriptor | null>(null);

  const send = async (body: ReportRequest) => {
    setStatus({ kind: "busy" });
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.status === 503 && body.mode === "text") {
        setMode("form");
        setOffline(true);
        setStatus({ kind: "idle" });
        return;
      }
      if (!res.ok) {
        setStatus({
          kind: "error",
          message:
            res.status === 429
              ? "Too many reports from this device. Wait a minute and try again."
              : "Could not send the report. Please use the answer form below.",
        });
        if (res.status !== 429) setMode("form");
        return;
      }
      onResult((await res.json()) as ReportResponse);
      setText("");
      setStatus({ kind: "idle" });
    } catch {
      setMode("form");
      setOffline(true);
      setStatus({ kind: "idle" });
    }
  };

  const busy = status.kind === "busy";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Where on campus?
          <select
            value={zone}
            onChange={(e) => setZone(e.target.value as ZoneId)}
            className={select}
          >
            {ZONES.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          You are
          <select
            value={reporter}
            onChange={(e) => setReporter(e.target.value as Reporter)}
            className={select}
          >
            {REPORTERS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">
        No name or phone number is asked or stored. You get a case number instead.
      </p>

      {offline && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-md border bg-muted/50 p-3 text-sm"
        >
          <WifiOff className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          The AI is not reachable right now. Answer a few questions instead; the advice is the same.
        </p>
      )}

      {mode === "text" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send({ mode: "text", text, zone, reporter, ...(dog ? { dog } : {}) });
          }}
          className="space-y-3"
        >
          <label className="block text-sm font-medium" htmlFor="report">
            What happened? Write in Marathi, Hindi or English.
          </label>
          <textarea
            id="report"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1200}
            rows={4}
            placeholder="A brown dog bit my leg near the canteen. It bled."
            className="block w-full rounded-md border bg-background px-3 py-2 text-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          />
          <DogPhoto onDog={setDog} />
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            Try an example:
            {EXAMPLES.map((ex) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => {
                  setText(ex.text);
                  setZone(ex.zone);
                }}
                className="rounded-full border px-2.5 py-1 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {ex.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={busy || text.trim().length < 5}>
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              Submit report
            </Button>
            <Button type="button" variant="outline" onClick={() => setMode("form")}>
              Answer questions instead
            </Button>
          </div>
        </form>
      ) : (
        <ReportForm
          busy={busy}
          onSubmit={(r: FormReport) => void send({ mode: "form", zone, reporter, ...r })}
        />
      )}

      {status.kind === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {status.message}
        </p>
      )}
    </div>
  );
}
