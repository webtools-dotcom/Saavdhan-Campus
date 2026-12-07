import { CircleAlert, CircleCheck, CircleX } from "lucide-react";
import type { ComplianceCheck } from "@/lib/campus/compliance";

const ICON = {
  ok: { Icon: CircleCheck, className: "text-primary", label: "Met" },
  warn: {
    Icon: CircleAlert,
    className: "text-amber-600 dark:text-amber-400",
    label: "Needs attention",
  },
  fail: { Icon: CircleX, className: "text-destructive", label: "Not met" },
} as const;

export function CompliancePanel({ checks }: { checks: ComplianceCheck[] }) {
  const open = checks.filter((c) => c.status !== "ok").length;
  return (
    <section aria-labelledby="compliance-title" className="h-full rounded-xl border bg-card">
      <div className="border-b px-5 py-4">
        <h2 id="compliance-title" className="font-semibold">
          Supreme Court and UGC checklist
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Computed live from the logbook. {open} of {checks.length} items need action.
        </p>
      </div>
      <ul className="grid gap-x-6 px-5 xl:grid-cols-2">
        {checks.map((c) => {
          const { Icon, className, label } = ICON[c.status];
          return (
            <li
              key={c.id}
              className="flex gap-3 border-b py-3.5 last:border-b-0 xl:[&:nth-last-child(2)]:border-b-0"
            >
              <Icon className={`mt-0.5 size-[18px] shrink-0 ${className}`} aria-label={label} />
              <div className="min-w-0">
                <p className="text-sm font-medium">{c.title}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{c.evidence}</p>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground/80">{c.basis}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
