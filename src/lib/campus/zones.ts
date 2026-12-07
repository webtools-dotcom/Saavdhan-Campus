/**
 * Zones of the demo campus, laid out in metres from its centre (x east, y north). The campus is
 * fictional; replace ZONES and CAMPUS_CENTRE to deploy for a real institution.
 */
import { z } from "zod";
import type { Point } from "@/lib/dogs/geo";

export const ZoneIdSchema = z.enum([
  "main_gate",
  "parking",
  "admin_block",
  "academic_a",
  "academic_b",
  "library",
  "canteen",
  "sports_ground",
  "boys_hostel",
  "girls_hostel",
]);
export type ZoneId = z.infer<typeof ZoneIdSchema>;

export interface Zone {
  id: ZoneId;
  name: string;
  x: number;
  y: number;
  /** Food and night-time footfall attract dogs; UGC asks for daily waste removal and vigil here. */
  highRisk: boolean;
}

export const ZONES: readonly Zone[] = [
  { id: "main_gate", name: "Main gate", x: 0, y: -220, highRisk: false },
  { id: "parking", name: "Parking", x: -150, y: -180, highRisk: false },
  { id: "admin_block", name: "Admin block", x: 0, y: -120, highRisk: false },
  { id: "academic_a", name: "Academic block A", x: -130, y: -30, highRisk: false },
  { id: "academic_b", name: "Academic block B", x: 130, y: -30, highRisk: false },
  { id: "library", name: "Library", x: 0, y: 40, highRisk: false },
  { id: "canteen", name: "Canteen", x: 150, y: 90, highRisk: true },
  { id: "sports_ground", name: "Sports ground", x: -160, y: 110, highRisk: false },
  { id: "boys_hostel", name: "Boys hostel", x: -120, y: 210, highRisk: true },
  { id: "girls_hostel", name: "Girls hostel", x: 140, y: 210, highRisk: true },
];

const CAMPUS_CENTRE: Point = { lat: 18.5, lng: 73.8 };
const M_PER_DEG_LAT = 111_320;

export function zoneById(id: ZoneId): Zone {
  const zone = ZONES.find((z) => z.id === id);
  if (!zone) throw new Error(`unknown_zone: ${id}`);
  return zone;
}

/** Geographic point of a zone, so the same distance maths works on campus and in a city. */
export function zonePoint(id: ZoneId): Point {
  const z = zoneById(id);
  const lat = CAMPUS_CENTRE.lat + z.y / M_PER_DEG_LAT;
  const lng =
    CAMPUS_CENTRE.lng + z.x / (M_PER_DEG_LAT * Math.cos((CAMPUS_CENTRE.lat * Math.PI) / 180));
  return { lat, lng };
}
