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

export function CompliancePanel({ score, checks }: { score: number; checks: ComplianceCheck[] }) {
  const r = 34;
  const circ = 2 * Math.PI * r;
  return (
    <section aria-labelledby="compliance-title" className="rounded-xl border bg-card p-5">
      <div className="flex items-center gap-5">
        <svg viewBox="0 0 80 80" className="size-20 shrink-0" aria-hidden="true">
          <circle cx="40" cy="40" r={r} className="fill-none stroke-muted" strokeWidth="8" />
          <circle
            cx="40"
            cy="40"
            r={r}
            className={`fill-none ${score >= 80 ? "stroke-primary" : score >= 50 ? "stroke-amber-500" : "stroke-destructive"}`}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${(score / 100) * circ} ${circ}`}
            transform="rotate(-90 40 40)"
          />
          <text
            x="40"
            y="46"
            textAnchor="middle"
            className="fill-foreground text-[18px] font-semibold"
          >
            {score}%
          </text>
        </svg>
        <div>
          <h2 id="compliance-title" className="text-lg font-semibold">
            Compliance with the Supreme Court and UGC directions
          </h2>
          <p className="text-sm text-muted-foreground">
            Computed live from the logbook. {checks.filter((c) => c.status !== "ok").length} items
            need action.
          </p>
        </div>
      </div>
      <ul className="mt-5 divide-y">
        {checks.map((c) => {
          const { Icon, className, label } = ICON[c.status];
          return (
            <li key={c.id} className="flex gap-3 py-3">
              <Icon className={`mt-0.5 size-5 shrink-0 ${className}`} aria-label={label} />
              <div className="min-w-0">
                <p className="text-sm font-medium">{c.title}</p>
                <p className="text-sm text-muted-foreground">{c.evidence}</p>
                <p className="mt-0.5 text-xs text-muted-foreground/80">{c.basis}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
