/** Presentation helpers: wording and files derived from computed facts. Pure, browser-safe. */
import type { ExposureAssessment } from "@/lib/rabies/exposure";
import type { DoseSchedule } from "@/lib/rabies/schedule";

/** "2026-12-09" -> "Wed, 9 Dec". */
export function formatDay(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/** Honest wording for a repeat-dog match: text reports alone only reach "possibly". */
export function matchConfidence(similarity: number): "likely" | "possibly" {
  return similarity >= 0.85 ? "likely" : "possibly";
}

export function urgencyHeadline(a: ExposureAssessment): string {
  switch (a.urgency) {
    case "immediately":
      return "Go to a government hospital today for the vaccine and immunoglobulin";
    case "today":
      return "Start the anti-rabies vaccine today";
    case "see_doctor":
      return "Show the wound to a doctor today";
    case "wash_only":
      return "Wash the area well; no vaccine is needed for this kind of contact";
  }
}

/**
 * Calendar file with one all-day event per dose and an alarm at 6 pm the evening before.
 * Phone reminders raised course completion in Indian trials (see SOURCES.md).
 */
export function buildIcs(schedule: DoseSchedule): string {
  const ymd = (iso: string) => iso.replaceAll("-", "");
  const total = schedule.doses.length;
  const events = schedule.doses.flatMap((d) => [
    "BEGIN:VEVENT",
    `UID:saavdhan-${ymd(schedule.doses[0]?.date ?? d.date)}-${d.visit}@saavdhan`,
    `DTSTAMP:${ymd(d.date)}T000000Z`,
    `DTSTART;VALUE=DATE:${ymd(d.date)}`,
    `SUMMARY:Anti-rabies vaccine: dose ${d.visit} of ${total}`,
    "DESCRIPTION:Take your vaccine card. Finish every dose even if the wound has healed.",
    "BEGIN:VALARM",
    "TRIGGER:-PT6H",
    "ACTION:DISPLAY",
    `DESCRIPTION:Tomorrow: anti-rabies vaccine dose ${d.visit} of ${total}`,
    "END:VALARM",
    "END:VEVENT",
  ]);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Saavdhan//Dose reminders//EN",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");
}
