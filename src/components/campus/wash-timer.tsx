"use client";

import { Droplets, Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const WASH_SECONDS = 15 * 60;

/** 15-minute wash countdown: soap and running water is the most important first aid. */
export function WashTimer() {
  const [left, setLeft] = useState(WASH_SECONDS);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const done = left === 0;
  const progress = 1 - left / WASH_SECONDS;

  return (
    <section
      aria-labelledby="wash-title"
      className="rounded-xl border border-primary/30 bg-primary/5 p-5 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <Droplets className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 id="wash-title" className="font-semibold">
            First: wash the wound for 15 minutes
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Soap and running water. Do not apply chilli, oil or turmeric, and do not bandage
            tightly.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <span
              className="font-mono text-5xl font-semibold tracking-tight tabular-nums"
              aria-label={`${mm} minutes ${ss} seconds left`}
            >
              {mm}:{ss}
            </span>
            <div className="flex gap-2">
              <Button type="button" size="sm" onClick={() => setRunning((r) => !r)} disabled={done}>
                {running ? (
                  <Pause className="size-4" aria-hidden="true" />
                ) : (
                  <Play className="size-4" aria-hidden="true" />
                )}
                {running ? "Pause" : "Start"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setRunning(false);
                  setLeft(WASH_SECONDS);
                }}
                aria-label="Reset timer"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
          <div className="mt-4 h-1 overflow-hidden rounded-full bg-primary/15" aria-hidden="true">
            <div
              className="h-full bg-primary transition-[width] motion-reduce:transition-none"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          <p aria-live="polite" className="sr-only">
            {done ? "Washing done. Now go to the hospital." : ""}
          </p>
          {done && <p className="mt-3 text-sm font-medium">Done. Now go to the hospital.</p>}
        </div>
      </div>
    </section>
  );
}
