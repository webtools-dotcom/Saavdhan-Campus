"use client";

import { ClipboardCheck, Lock, LockOpen, RotateCcw } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { OfficerAction } from "@/lib/campus/actions";
import type { CampusDashboard } from "@/lib/campus/dashboard";

/** Sends one officer action; resolves to the new dashboard, or throws with a readable reason. */
export async function sendOfficerAction(
  pin: string,
  action: OfficerAction,
): Promise<CampusDashboard> {
  const res = await fetch("/api/officer", {
    method: "POST",
    headers: { "content-type": "application/json", "x-officer-pin": pin },
    body: JSON.stringify(action),
  });
  if (res.status === 401) throw new Error("Wrong PIN.");
  if (res.status === 429) throw new Error("Too many attempts. Wait a minute.");
  if (!res.ok) throw new Error("That could not be saved. Try again.");
  return (await res.json()) as CampusDashboard;
}

/** PIN unlock plus the campus-wide action (log an inspection). Row actions live in each panel. */
export function OfficerActions({
  pin,
  onPin,
  onAct,
  message,
}: {
  pin: string | null;
  onPin: (pin: string | null) => void;
  onAct: ((action: OfficerAction, done: string) => void) | undefined;
  message: string;
}) {
  const [draft, setDraft] = useState("");

  const unlock = (e: FormEvent) => {
    e.preventDefault();
    if (draft.trim()) onPin(draft.trim());
    setDraft("");
  };

  return (
    <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
      {pin && onAct ? (
        <>
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <LockOpen className="size-4 text-primary" aria-hidden="true" />
            Officer actions unlocked
          </p>
          <Button
            size="sm"
            onClick={() =>
              onAct({ action: "log_inspection", issuesFound: 0 }, "Inspection logged for today.")
            }
          >
            <ClipboardCheck aria-hidden="true" />
            Log today&apos;s inspection
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onAct({ action: "reset_demo" }, "Demo campus reset.")}
          >
            <RotateCcw aria-hidden="true" />
            Reset demo
          </Button>
          <Button size="sm" variant="ghost" onClick={() => onPin(null)}>
            Lock
          </Button>
        </>
      ) : (
        <form onSubmit={unlock} className="flex flex-wrap items-center gap-2">
          <Lock className="size-4 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="officer-pin" className="text-sm font-medium">
            Officer PIN
          </label>
          <Input
            id="officer-pin"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="h-8 w-28"
          />
          <Button size="sm" type="submit" variant="outline">
            Unlock actions
          </Button>
        </form>
      )}
      <p role="status" className="text-sm text-muted-foreground">
        {message}
      </p>
    </div>
  );
}
