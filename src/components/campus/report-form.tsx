"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { DogDescriptor } from "@/lib/dogs/descriptor";
import type { Animal, Contact } from "@/lib/rabies/exposure";
import type { ExposureFacts } from "@/lib/saavdhan/guidance";
import type { ReportKind } from "@/lib/campus/types";

const KINDS: { value: ReportKind; label: string; hint: string }[] = [
  { value: "bite", label: "Bitten or scratched", hint: "Teeth, claws or saliva touched skin" },
  { value: "aggressive", label: "Chased or attacked", hint: "No contact with skin" },
  { value: "sighting", label: "Dog seen", hint: "For example inside a hostel or canteen" },
];

const CONTACTS: { value: Contact; label: string }[] = [
  { value: "bite_through_skin", label: "Bite that broke the skin or bled" },
  { value: "scratch_bleeding", label: "Scratch that bled" },
  { value: "scratch_no_blood", label: "Scratch without blood" },
  { value: "nibble_uncovered_skin", label: "Nibble on bare skin" },
  { value: "lick_broken_skin", label: "Lick on a wound" },
  { value: "saliva_on_mucosa", label: "Saliva in eyes, mouth or nose" },
];

const COLOURS: DogDescriptor["colours"][number][] = [
  "brown",
  "black",
  "white",
  "tan",
  "grey",
  "cream",
];
const select =
  "mt-2 block h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal transition-colors hover:border-foreground/25 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

export interface FormReport {
  kind: ReportKind;
  exposure: ExposureFacts | null;
  dog: DogDescriptor | null;
}

/** Offline answer form: the same rules as the Gemini path, no model needed. */
export function ReportForm({
  onSubmit,
  busy,
}: {
  onSubmit: (r: FormReport) => void;
  busy: boolean;
}) {
  const [kind, setKind] = useState<ReportKind>("bite");
  const [animal, setAnimal] = useState<Animal>("dog");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [vaccinated, setVaccinated] = useState(false);
  const [weakImmunity, setWeakImmunity] = useState(false);
  const [colour, setColour] = useState("");

  const toggle = (c: Contact) =>
    setContacts((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]));
  const ready = kind !== "bite" || contacts.length > 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const dog: DogDescriptor | null = colour
      ? {
          colours: [colour as DogDescriptor["colours"][number]],
          pattern: "unknown",
          size: "unknown",
          earNotch: "unknown",
          collar: "unknown",
        }
      : null;
    onSubmit({
      kind,
      exposure:
        kind === "bite"
          ? { animal, contacts, previouslyVaccinated: vaccinated, immunocompromised: weakImmunity }
          : null,
      dog,
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <fieldset>
        <legend className="text-sm font-medium">What happened?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {KINDS.map((k) => (
            <label
              key={k.value}
              className="flex cursor-pointer flex-col rounded-md border p-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
            >
              <span className="flex items-center gap-2 font-medium">
                <input
                  type="radio"
                  name="kind"
                  value={k.value}
                  checked={kind === k.value}
                  onChange={() => setKind(k.value)}
                />
                {k.label}
              </span>
              <span className="mt-1 text-xs text-muted-foreground">{k.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {kind === "bite" && (
        <>
          <label className="block text-sm font-medium">
            Which animal?
            <select
              value={animal}
              onChange={(e) => setAnimal(e.target.value as Animal)}
              className={select}
            >
              <option value="dog">Dog</option>
              <option value="cat">Cat</option>
              <option value="monkey">Monkey</option>
              <option value="other">Other animal</option>
            </select>
          </label>
          <fieldset>
            <legend className="text-sm font-medium">Contact. Tick all that apply.</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {CONTACTS.map((c) => (
                <label
                  key={c.value}
                  className="flex items-start gap-2 rounded-md border p-2.5 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={contacts.includes(c.value)}
                    onChange={() => toggle(c.value)}
                    className="mt-0.5"
                  />
                  {c.label}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="space-y-2 text-sm">
            <legend className="font-medium">About the person</legend>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={vaccinated}
                onChange={(e) => setVaccinated(e.target.checked)}
              />
              Already had a full rabies vaccine course
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={weakImmunity}
                onChange={(e) => setWeakImmunity(e.target.checked)}
              />
              Weak immunity (HIV, chemotherapy, long-term steroids)
            </label>
          </fieldset>
        </>
      )}

      <label className="block text-sm font-medium">
        Dog&apos;s main colour (optional, helps link repeat dogs)
        <select value={colour} onChange={(e) => setColour(e.target.value)} className={select}>
          <option value="">Not sure</option>
          {COLOURS.map((c) => (
            <option key={c} value={c}>
              {c.charAt(0).toUpperCase() + c.slice(1)}
            </option>
          ))}
        </select>
      </label>

      <Button type="submit" disabled={busy || !ready} className="w-full sm:w-auto">
        Submit report
      </Button>
    </form>
  );
}
