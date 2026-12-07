"use client";

import { Loader2, WifiOff } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { ReportRequest, ReportResponse } from "@/lib/campus/contracts";
import { NMIET_ZONES } from "@/lib/campus/nmiet";
import type { CampusId, Reporter } from "@/lib/campus/types";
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
  "mt-2 block h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal transition-colors hover:border-foreground/25 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

type Status = { kind: "idle" } | { kind: "busy" } | { kind: "error"; message: string };

/** Free-text report through Gemini, switching to the offline form when the model is down. */
export function ReportPanel({
  onResult,
  campus = "demo",
}: {
  onResult: (res: ReportResponse) => void;
  campus?: CampusId;
}) {
  const [mode, setMode] = useState<"text" | "form">("text");
  const [text, setText] = useState("");
  const [zone, setZone] = useState<ZoneId>("canteen");
  const [reporter, setReporter] = useState<Reporter>("student");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [offline, setOffline] = useState(false);
  const [dog, setDog] = useState<DogDescriptor | null>(null);
  // Bumped after each sent report so the photo picker starts empty for the next one.
  const [photoKey, setPhotoKey] = useState(0);

  const send = async (body: ReportRequest) => {
    setStatus({ kind: "busy" });
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(campus === "nmiet" ? { ...body, campus } : body),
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
      setDog(null);
      setPhotoKey((k) => k + 1);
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
                {campus === "nmiet" ? NMIET_ZONES[z.id].label : z.name}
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

      {offline && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-sm"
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
          className="space-y-4"
        >
          <label className="block text-sm font-medium" htmlFor="report">
            What happened? Write in Marathi, Hindi or English.
          </label>
          <textarea
            id="report"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1200}
            rows={5}
            placeholder="A brown dog bit my leg near the canteen. It bled."
            className="-mt-1 block w-full resize-y rounded-md border border-input bg-background px-3.5 py-3 text-base leading-relaxed transition-colors placeholder:text-muted-foreground/70 hover:border-foreground/25 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          />
          <p className="-mt-2 text-right font-mono text-[11px] text-muted-foreground tabular-nums">
            {text.length}/1200
          </p>
          <DogPhoto key={photoKey} onDog={setDog} />
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="mr-1">Try an example</span>
            {EXAMPLES.map((ex) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => {
                  setText(ex.text);
                  setZone(ex.zone);
                }}
                className="rounded-full border bg-background px-3 py-1 text-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {ex.label}
              </button>
            ))}
          </div>
          <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center">
            <Button type="button" variant="ghost" onClick={() => setMode("form")}>
              Answer questions instead
            </Button>
            <Button
              type="submit"
              size="lg"
              className="h-10 px-5 sm:ml-auto sm:min-w-44"
              disabled={busy || text.trim().length < 5}
            >
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              Submit report
            </Button>
          </div>
          {busy && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              Gemini is reading your report. This usually takes 3 to 8 seconds.
            </p>
          )}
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
