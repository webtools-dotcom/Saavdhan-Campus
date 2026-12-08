"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CampusDashboard } from "@/lib/campus/dashboard";

const POLL_MS = 5_000;
const NONE: ReadonlySet<string> = new Set();

interface Polled {
  url: string;
  data: CampusDashboard;
  fresh: ReadonlySet<string>;
}

/**
 * Polls a campus dashboard every 5 s. Reports that arrive after the first load come back in
 * `fresh` so the UI can highlight them. `replace` shows a dashboard returned by an officer action
 * at once; poll responses that started before it are dropped, so the view never jumps back.
 */
export function useCampusPoll(url: string) {
  const [state, setState] = useState<Polled | null>(null);
  const [error, setError] = useState(false);
  const seen = useRef<Set<string> | null>(null);
  const lastWrite = useRef(0);

  useEffect(() => {
    let cancelled = false;
    seen.current = null;
    const load = async () => {
      const started = Date.now();
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const next = (await res.json()) as CampusDashboard;
        if (cancelled || started < lastWrite.current) return;
        const ids = next.logbook.map((e) => e.id);
        const known = seen.current;
        seen.current = new Set(ids);
        setState((cur) => ({
          url,
          data: next,
          fresh:
            known && cur?.url === url
              ? new Set([...cur.fresh, ...ids.filter((id) => !known.has(id))])
              : NONE,
        }));
        setError(false);
      } catch {
        if (!cancelled) setError(true);
      }
    };
    void load();
    const id = setInterval(() => void load(), POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [url]);

  const replace = useCallback(
    (next: CampusDashboard) => {
      lastWrite.current = Date.now();
      setState((cur) => ({ url, data: next, fresh: cur?.url === url ? cur.fresh : NONE }));
    },
    [url],
  );

  // A new URL (the pilot's sample switch) shows the loading state until its first response.
  const current = state?.url === url ? state : null;
  return { data: current?.data ?? null, fresh: current?.fresh ?? NONE, error, replace };
}
