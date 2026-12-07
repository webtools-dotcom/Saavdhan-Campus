/**
 * Firestore-backed campus store, so every phone and the officer's dashboard share one log across
 * server instances. Firestore holds only what people actually did (new reports, edits, inspections);
 * the fictional demo campus is laid underneath on every read, so its dates always stay relative to
 * today. A stored record with the same id as a demo record replaces it.
 */
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { type Firestore, getFirestore } from "firebase-admin/firestore";
import { demoState } from "@/lib/campus/sample";
import type { CampusIncident, CampusState, Inspection } from "@/lib/campus/types";
import type { CampusStore } from "./store";

export interface FirebaseCredentials {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

/** Credentials from the environment, or null when Firestore is not configured. */
export function firebaseCredentials(
  env: Record<string, string | undefined> = process.env,
): FirebaseCredentials | null {
  const projectId = env.FIREBASE_PROJECT_ID;
  const clientEmail = env.FIREBASE_CLIENT_EMAIL;
  const privateKey = env.FIREBASE_PRIVATE_KEY;
  if (!projectId || !clientEmail || !privateKey) return null;
  // Hosting dashboards often store the PEM with literal "\n"; restore real newlines.
  return { projectId, clientEmail, privateKey: privateKey.replace(/\\n/g, "\n") };
}

/** Merges stored records over the demo baseline by id; newest first is not needed (views sort). */
export function mergeById<T extends { id: string }>(base: T[], stored: T[]): T[] {
  const byId = new Map(base.map((r) => [r.id, r]));
  for (const r of stored) byId.set(r.id, r);
  return [...byId.values()];
}

// Each record is kept as one JSON string: no Firestore type quirks (nested arrays, undefined) and
// the app never queries by field.
const encode = (record: { id: string }) => ({ data: JSON.stringify(record) });

export class FirestoreStore implements CampusStore {
  private readonly db: Firestore;

  constructor(credentials: FirebaseCredentials) {
    const app = getApps()[0] ?? initializeApp({ credential: cert(credentials) });
    this.db = getFirestore(app);
  }

  private async all<T>(collection: string): Promise<T[]> {
    const snap = await this.db.collection(collection).get();
    return snap.docs.map((d) => JSON.parse(String(d.get("data"))) as T);
  }

  async read(): Promise<CampusState> {
    const demo = demoState(new Date());
    const [incidents, inspections] = await Promise.all([
      this.all<CampusIncident>("incidents"),
      this.all<Inspection>("inspections"),
    ]);
    return {
      config: demo.config,
      incidents: mergeById(demo.incidents, incidents),
      inspections: mergeById(demo.inspections, inspections),
    };
  }

  async addIncident(incident: CampusIncident): Promise<void> {
    await this.db.collection("incidents").doc(incident.id).set(encode(incident));
  }

  // ponytail: read-then-write without a transaction; two officers editing one case at the same
  // second could lose an edit. Wrap in runTransaction if more than one officer uses it.
  async updateIncident(id: string, update: (i: CampusIncident) => CampusIncident) {
    const current = (await this.read()).incidents.find((i) => i.id === id);
    if (!current) return null;
    const next = update(current);
    await this.addIncident(next);
    return next;
  }

  async addInspection(inspection: Inspection): Promise<void> {
    await this.db.collection("inspections").doc(inspection.id).set(encode(inspection));
  }

  async reset(): Promise<void> {
    for (const name of ["incidents", "inspections"]) {
      const snap = await this.db.collection(name).get();
      await Promise.all(snap.docs.map((d) => d.ref.delete()));
    }
  }
}
