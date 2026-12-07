/**
 * Links reports that are likely the same dog: close in space, close in time, similar description.
 * Pure and deterministic; the model only supplies the descriptor.
 */
import { type DogDescriptor, similarity } from "./descriptor";
import { daysBetween, distanceM } from "./geo";

/** Any report where a dog was seen: a bite, an aggressive encounter or a sighting. */
export interface DogSighting {
  id: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  lat: number;
  lng: number;
  area: string;
  dog: DogDescriptor | null;
}

export interface MatchRules {
  radiusM: number;
  windowDays: number;
  minSimilarity: number;
}

/** A campus is small, so reports must be closer than in a city to count as one dog's territory. */
const CAMPUS_MATCH_RULES: MatchRules = { radiusM: 200, windowDays: 30, minSimilarity: 0.7 };

export interface DogMatch {
  reportId: string;
  distanceM: number;
  daysApart: number;
  similarity: number;
}

function compare(a: DogSighting, b: DogSighting, dogA: DogDescriptor, dogB: DogDescriptor) {
  return {
    distanceM: distanceM(a, b),
    daysApart: Math.abs(daysBetween(a.date, b.date)),
    similarity: similarity(dogA, dogB),
  };
}

function isMatch(m: ReturnType<typeof compare>, rules: MatchRules): boolean {
  return (
    m.distanceM <= rules.radiusM &&
    m.daysApart <= rules.windowDays &&
    m.similarity >= rules.minSimilarity
  );
}

/** Other reports that are likely the same dog as `report`, best match first. */
export function findLikelySameDog(
  report: DogSighting,
  others: DogSighting[],
  rules: MatchRules = CAMPUS_MATCH_RULES,
): DogMatch[] {
  const dog = report.dog;
  if (!dog) return [];
  const matches: DogMatch[] = [];
  for (const other of others) {
    if (other.id === report.id || !other.dog) continue;
    const m = compare(report, other, dog, other.dog);
    if (isMatch(m, rules)) matches.push({ reportId: other.id, ...m });
  }
  return matches.sort((x, y) => y.similarity - x.similarity || x.distanceM - y.distanceM);
}

export interface RepeatDog {
  reportIds: string[];
  area: string;
  firstDate: string;
  lastDate: string;
  /** true = ear notch seen (ABC-sterilised), false = seen without one, null = never seen. */
  sterilised: boolean | null;
}

/** Groups reports into likely individual dogs (linked transitively); returns dogs seen 2+ times. */
export function clusterRepeatDogs(
  reports: DogSighting[],
  rules: MatchRules = CAMPUS_MATCH_RULES,
): RepeatDog[] {
  const withDog = reports.filter((r): r is DogSighting & { dog: DogDescriptor } => r.dog !== null);
  const parent = withDog.map((_, i) => i);
  // ponytail: O(n²) pairwise pass, fine for a campus's month of reports; add a spatial grid past ~5k.
  const find = (i: number): number => {
    let root = i;
    while ((parent[root] ?? root) !== root) root = parent[root] ?? root;
    return root;
  };

  for (let i = 0; i < withDog.length; i++) {
    for (let j = i + 1; j < withDog.length; j++) {
      const a = withDog[i];
      const b = withDog[j];
      if (a && b && isMatch(compare(a, b, a.dog, b.dog), rules)) parent[find(i)] = find(j);
    }
  }

  const groups = new Map<number, (DogSighting & { dog: DogDescriptor })[]>();
  withDog.forEach((r, i) => {
    const root = find(i);
    groups.set(root, [...(groups.get(root) ?? []), r]);
  });

  return [...groups.values()]
    .filter((g) => g.length >= 2)
    .map((g) => {
      const dates = g.map((r) => r.date).sort();
      const notches = new Set(g.map((r) => r.dog.earNotch).filter((n) => n !== "unknown"));
      return {
        reportIds: g.map((r) => r.id),
        area: mostCommon(g.map((r) => r.area)),
        firstDate: dates[0] ?? "",
        lastDate: dates.at(-1) ?? "",
        sterilised: notches.size === 1 ? notches.has("notched") : null,
      };
    })
    .sort((a, b) => b.reportIds.length - a.reportIds.length);
}

function mostCommon(values: string[]): string {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return (
    [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? ""
  );
}
