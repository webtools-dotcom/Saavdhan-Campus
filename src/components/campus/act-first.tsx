import { Siren } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CampusRepeatDog } from "@/lib/campus/activity";

/** The single most urgent action: a dog that bit or attacked and is still on campus. */
export function ActFirst({
  dog,
  onShelter,
}: {
  dog: CampusRepeatDog;
  /** Present only once the officer has unlocked actions. */
  onShelter?: () => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-destructive/30 bg-destructive/[0.06] p-4 sm:p-5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-destructive/15 text-destructive">
        <Siren className="size-5" aria-hidden="true" />
      </span>
      <p className="min-w-0 flex-1 text-sm leading-relaxed">
        <strong className="font-semibold">Act first:</strong> one{" "}
        {dog.sterilised === false ? "unsterilised " : ""}dog is linked to {dog.reportIds.length}{" "}
        reports around {dog.area} ({dog.bites} bites, {dog.aggressive} aggressive) and is still on
        campus. The Supreme Court order requires it to be moved to a shelter, not released here.
      </p>
      {onShelter && (
        <Button size="sm" variant="destructive" onClick={onShelter}>
          Mark moved to shelter
        </Button>
      )}
    </div>
  );
}
