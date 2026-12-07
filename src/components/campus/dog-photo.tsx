"use client";

import { Camera, Loader2, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { DogDescriptor } from "@/lib/dogs/descriptor";

const MAX_SIDE = 512;

/** Shrinks a photo in the browser to a 512 px JPEG, so only ~40 KB is sent and nothing is kept. */
async function shrink(file: File): Promise<{ mimeType: "image/jpeg"; data: string }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const data = canvas.toDataURL("image/jpeg", 0.75).split(",")[1] ?? "";
  return { mimeType: "image/jpeg", data };
}

const EAR = { notched: "ear notched (sterilised)", not_notched: "ear not notched", unknown: "" };

/** Human summary of what Gemini saw, e.g. "tan + white · patches · medium · ear not notched". */
function describe(dog: DogDescriptor): string {
  return [
    dog.colours.join(" + "),
    dog.pattern === "unknown" ? "" : dog.pattern,
    dog.size === "unknown" ? "" : dog.size,
    EAR[dog.earNotch],
    dog.collar === "yes" ? "collar" : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

type State =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "done"; dog: DogDescriptor; preview: string }
  | { kind: "error"; message: string };

/** Optional photo of the dog. Gemini turns it into features used to link repeat dogs. */
export function DogPhoto({ onDog }: { onDog: (dog: DogDescriptor | null) => void }) {
  const [state, setState] = useState<State>({ kind: "idle" });

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setState({ kind: "busy" });
    onDog(null);
    try {
      const image = await shrink(file);
      const res = await fetch("/api/describe-dog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(image),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { dog } = (await res.json()) as { dog: DogDescriptor | null };
      if (!dog) {
        setState({ kind: "error", message: "No dog found in that photo. You can still submit." });
        return;
      }
      onDog(dog);
      setState({ kind: "done", dog, preview: `data:image/jpeg;base64,${image.data}` });
    } catch {
      setState({
        kind: "error",
        message: "Could not read the photo right now. You can still submit without it.",
      });
    }
  };

  const clear = () => {
    onDog(null);
    setState({ kind: "idle" });
  };

  return (
    <div className="rounded-md border border-dashed p-3">
      {state.kind === "done" ? (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- local data URL preview */}
          <img src={state.preview} alt="" className="size-14 rounded-md object-cover" />
          <p className="min-w-0 flex-1 text-sm">
            <span className="font-medium">Gemini sees:</span> {describe(state.dog)}
          </p>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={clear}
            aria-label="Remove photo"
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center gap-2 text-sm focus-within:ring-2 focus-within:ring-ring">
          {state.kind === "busy" ? (
            <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
          ) : (
            <Camera className="size-4 text-primary" aria-hidden="true" />
          )}
          <span className="font-medium">
            {state.kind === "busy" ? "Reading the photo…" : "Add a photo of the dog (optional)"}
          </span>
          <span className="text-muted-foreground">helps spot the same dog again</span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            disabled={state.kind === "busy"}
            onChange={(e) => {
              void pick(e.target.files?.[0]);
              // Allow choosing the same file again after removing it.
              e.target.value = "";
            }}
          />
        </label>
      )}
      {state.kind === "error" && (
        <p role="status" className="mt-2 text-sm text-muted-foreground">
          {state.message}
        </p>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        The photo is not stored. Only the description goes with your report.
      </p>
    </div>
  );
}
