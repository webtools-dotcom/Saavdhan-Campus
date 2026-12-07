import { useSyncExternalStore } from "react";

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const m = typeof window.matchMedia === "function" ? window.matchMedia(REDUCED) : null;
  m?.addEventListener("change", cb);
  return () => m?.removeEventListener("change", cb);
};
const motionOk = () =>
  typeof window.matchMedia === "function" && !window.matchMedia(REDUCED).matches;

/** True when animations may run: in the browser and without prefers-reduced-motion. */
export function useMotion(): boolean {
  return useSyncExternalStore(subscribe, motionOk, () => false);
}
