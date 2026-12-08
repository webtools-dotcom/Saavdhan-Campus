"use client";

import { NMIET_ZONES } from "@/lib/campus/nmiet";
import type { CampusId, Reporter } from "@/lib/campus/types";
import { type ZoneId, ZONES } from "@/lib/campus/zones";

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

/** Where the dog was and who is reporting; shared by the free-text and answer-form modes. */
export function WhereAndWho({
  campus,
  zone,
  setZone,
  reporter,
  setReporter,
}: {
  campus: CampusId;
  zone: ZoneId;
  setZone: (z: ZoneId) => void;
  reporter: Reporter;
  setReporter: (r: Reporter) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm font-medium">
        Where on campus?
        <select value={zone} onChange={(e) => setZone(e.target.value as ZoneId)} className={select}>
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
  );
}

/** One-tap sample reports in Marathi, Hindi and English. */
export function ExampleReports({ onPick }: { onPick: (text: string, zone: ZoneId) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <span className="mr-1">Try an example</span>
      {EXAMPLES.map((ex) => (
        <button
          key={ex.label}
          type="button"
          onClick={() => onPick(ex.text, ex.zone)}
          className="rounded-full border bg-background px-3 py-1 text-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {ex.label}
        </button>
      ))}
    </div>
  );
}
