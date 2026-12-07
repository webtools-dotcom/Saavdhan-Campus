/**
 * Campus incident store. In-memory and seeded with the demo campus by default; Firestore is used
 * when credentials are configured (see firestore-store.ts), so every phone and the officer's
 * dashboard share one log.
 */
import { demoState } from "@/lib/campus/sample";
import type { CampusIncident, CampusState, Inspection } from "@/lib/campus/types";
import { FirestoreStore, firebaseCredentials } from "./firestore-store";

export interface CampusStore {
  read(): Promise<CampusState>;
  addIncident(incident: CampusIncident): Promise<void>;
  /** Applies `update` to one incident; returns the new record or null if the id is unknown. */
  updateIncident(
    id: string,
    update: (incident: CampusIncident) => CampusIncident,
  ): Promise<CampusIncident | null>;
  addInspection(inspection: Inspection): Promise<void>;
  /** Drops everything recorded and goes back to the demo campus. */
  reset(): Promise<void>;
}

// ponytail: per-server-instance memory; fine for local runs and tests, Firestore for deployments.
class MemoryStore implements CampusStore {
  constructor(private state: CampusState) {}

  read(): Promise<CampusState> {
    return Promise.resolve(structuredClone(this.state));
  }

  addIncident(incident: CampusIncident): Promise<void> {
    this.state.incidents.push(incident);
    return Promise.resolve();
  }

  updateIncident(id: string, update: (i: CampusIncident) => CampusIncident) {
    const index = this.state.incidents.findIndex((i) => i.id === id);
    const current = this.state.incidents[index];
    if (!current) return Promise.resolve(null);
    const next = update(current);
    this.state.incidents[index] = next;
    return Promise.resolve(next);
  }

  addInspection(inspection: Inspection): Promise<void> {
    this.state.inspections.push(inspection);
    return Promise.resolve();
  }

  reset(): Promise<void> {
    this.state = demoState(new Date());
    return Promise.resolve();
  }
}

let store: CampusStore | null = null;

export function getStore(): CampusStore {
  if (!store) {
    const credentials = firebaseCredentials();
    store = credentials ? new FirestoreStore(credentials) : new MemoryStore(demoState(new Date()));
  }
  return store;
}

/** Tests only: start from a known state. */
export function resetStore(state: CampusState): void {
  store = new MemoryStore(structuredClone(state));
}
