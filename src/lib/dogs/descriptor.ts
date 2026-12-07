/**
 * Structured description of a dog, as Gemini returns it from a photo or a reporter's words.
 * Anything the source does not state is "unknown", never guessed. Similarity is deterministic so the
 * same inputs always link the same reports.
 */
import { z } from "zod";

const ColourSchema = z.enum(["black", "brown", "tan", "white", "grey", "cream"]);
export const DogDescriptorSchema = z.object({
  colours: z.array(ColourSchema).min(1).max(3),
  pattern: z.enum(["solid", "patches", "spotted", "brindle", "unknown"]),
  size: z.enum(["small", "medium", "large", "unknown"]),
  /** A notched ear tip marks a dog that was sterilised and vaccinated under the ABC programme. */
  earNotch: z.enum(["notched", "not_notched", "unknown"]),
  collar: z.enum(["yes", "no", "unknown"]),
});
export type DogDescriptor = z.infer<typeof DogDescriptorSchema>;

/** Full weight when both are known and equal, half when either is unknown, none when they differ. */
function attribute(a: string, b: string, weight: number): number {
  if (a === "unknown" || b === "unknown") return weight / 2;
  return a === b ? weight : 0;
}

/**
 * 0 to 1. Weights: colours 0.4, pattern 0.2, size 0.2, ear notch 0.1, collar 0.1. A notched ear on
 * one report and an un-notched ear on the other is a hard mismatch: they cannot be the same dog.
 * Colours use overlap, so "brown" is compatible with "brown and tan".
 */
export function similarity(a: DogDescriptor, b: DogDescriptor): number {
  if (attribute(a.earNotch, b.earNotch, 1) === 0) return 0;

  const cb = new Set(b.colours);
  const shared = new Set(a.colours.filter((c) => cb.has(c))).size;
  const colours = shared / Math.min(new Set(a.colours).size, cb.size);

  const score =
    0.4 * colours +
    attribute(a.pattern, b.pattern, 0.2) +
    attribute(a.size, b.size, 0.2) +
    attribute(a.earNotch, b.earNotch, 0.1) +
    attribute(a.collar, b.collar, 0.1);
  return Math.round(score * 100) / 100;
}
