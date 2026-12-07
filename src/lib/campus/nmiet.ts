/**
 * Live pilot at NMIET (Nutan Maharashtra Institute of Engineering and Technology), Talegaon
 * Dabhade, Pune. Zones keep the demo campus ids so the same rules and sample data apply; only the
 * labels and positions are real. Positions were placed by hand on satellite imagery; edit
 * NMIET_ZONES to correct them.
 *
 * ponytail: same-dog matching still uses the demo layout distances between zone ids; switch to
 * distances from these coordinates if the pilot grows past the shared zone list.
 */
import type { CampusId, CampusState } from "./types";
import type { ZoneId } from "./zones";

export const NMIET = {
  name: "NMIET, Talegaon Dabhade",
  // Esri imagery for Talegaon stops at zoom 18; deeper tiles are blank placeholders.
  zoom: 18,
  bounds: { north: 18.731131, south: 18.727692, west: 73.663201, east: 73.665285 },
} as const;

export const NMIET_ZONES: Record<ZoneId, { label: string; lat: number; lng: number }> = {
  admin_block: { label: "Main building", lat: 18.730897, lng: 73.663449 },
  parking: { label: "Parking", lat: 18.73074, lng: 73.663944 },
  library: { label: "Library", lat: 18.730193, lng: 73.663779 },
  canteen: { label: "Canteen", lat: 18.729998, lng: 73.664513 },
  main_gate: { label: "Main gate", lat: 18.729724, lng: 73.664315 },
  academic_a: { label: "PCET's NMIET block", lat: 18.728943, lng: 73.664645 },
  academic_b: { label: "East block", lat: 18.728669, lng: 73.665037 },
  sports_ground: { label: "Basketball court", lat: 18.728552, lng: 73.664728 },
  girls_hostel: { label: "Hostel (north)", lat: 18.728142, lng: 73.665037 },
  boys_hostel: { label: "Hostel", lat: 18.727927, lng: 73.664852 },
};

const TILE = 256;

/** Web Mercator: latitude and longitude to world pixels at a zoom level. */
export function project(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const size = TILE * 2 ** zoom;
  const s = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * size,
    y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * size,
  };
}

/** The pixel box of the bounds, and every map tile needed to cover it. */
export function mapView(
  bounds: { north: number; south: number; west: number; east: number },
  zoom: number,
): { x: number; y: number; w: number; h: number; tiles: { x: number; y: number }[] } {
  const nw = project(bounds.north, bounds.west, zoom);
  const se = project(bounds.south, bounds.east, zoom);
  const tiles: { x: number; y: number }[] = [];
  for (let ty = Math.floor(nw.y / TILE); ty <= Math.floor(se.y / TILE); ty++) {
    for (let tx = Math.floor(nw.x / TILE); tx <= Math.floor(se.x / TILE); tx++) {
      tiles.push({ x: tx, y: ty });
    }
  }
  return { x: nw.x, y: nw.y, w: se.x - nw.x, h: se.y - nw.y, tiles };
}

/** Keeps each campus's reports apart: the demo never shows pilot reports, and vice versa. */
export function stateFor(state: CampusState, campus: CampusId): CampusState {
  return campus === "nmiet"
    ? { ...state, incidents: state.incidents.filter((i) => i.campus === "nmiet"), inspections: [] }
    : { ...state, incidents: state.incidents.filter((i) => i.campus !== "nmiet") };
}
