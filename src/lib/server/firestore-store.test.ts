import { describe, expect, it, vi } from "vitest";
import { demoState } from "@/lib/campus/sample";

// A tiny in-memory stand-in for the Firestore calls the store makes.
const docs = new Map<string, Map<string, { data: string }>>();
vi.mock("firebase-admin/app", () => ({
  cert: (c: unknown) => c,
  getApps: () => [],
  initializeApp: () => ({}),
}));
vi.mock("firebase-admin/firestore", () => ({
  getFirestore: () => ({
    collection: (name: string) => {
      const col = docs.get(name) ?? new Map<string, { data: string }>();
      docs.set(name, col);
      return {
        doc: (id: string) => ({
          set: (v: { data: string }) => Promise.resolve(void col.set(id, v)),
        }),
        get: () =>
          Promise.resolve({
            docs: [...col.entries()].map(([id, v]) => ({
              get: () => v.data,
              ref: { delete: () => Promise.resolve(void col.delete(id)) },
            })),
          }),
      };
    },
  }),
}));

const { FirestoreStore, firebaseCredentials, mergeById } = await import("./firestore-store");

describe("firestore store", () => {
  it("is configured only when all three variables are set, and restores PEM newlines", () => {
    expect(firebaseCredentials({ FIREBASE_PROJECT_ID: "p" })).toBeNull();
    expect(
      firebaseCredentials({
        FIREBASE_PROJECT_ID: "p",
        FIREBASE_CLIENT_EMAIL: "e",
        FIREBASE_PRIVATE_KEY: "a\\nb",
      }),
    ).toEqual({ projectId: "p", clientEmail: "e", privateKey: "a\nb" });
  });

  it("lets a stored record replace the demo record with the same id", () => {
    const merged = mergeById(
      [
        { id: "a", v: 1 },
        { id: "b", v: 1 },
      ],
      [
        { id: "b", v: 2 },
        { id: "c", v: 2 },
      ],
    );
    expect(merged).toEqual([
      { id: "a", v: 1 },
      { id: "b", v: 2 },
      { id: "c", v: 2 },
    ]);
  });

  it("keeps new reports, edits and inspections on top of the demo campus", async () => {
    const store = new FirestoreStore({ projectId: "p", clientEmail: "e", privateKey: "k" });
    const demo = demoState(new Date());
    const first = demo.incidents[0];
    if (!first) throw new Error("demo has incidents");

    await store.addIncident({ ...first, id: "new-1", caseRef: "SV-9001" });
    await store.addInspection({
      id: "i-new",
      date: "2026-12-07",
      zonesChecked: [],
      issuesFound: 0,
    });
    const updated = await store.updateIncident(first.id, (i) => ({
      ...i,
      dogOutcome: "not_found",
    }));
    expect(await store.updateIncident("missing", (i) => i)).toBeNull();

    const state = await store.read();
    expect(updated?.dogOutcome).toBe("not_found");
    expect(state.incidents).toHaveLength(demo.incidents.length + 1);
    expect(state.incidents.find((i) => i.id === first.id)?.dogOutcome).toBe("not_found");
    expect(state.inspections.map((i) => i.id)).toContain("i-new");

    await store.reset();
    const after = await store.read();
    expect(after.incidents).toHaveLength(demo.incidents.length);
    expect(after.incidents.find((i) => i.id === first.id)?.dogOutcome).toBe(first.dogOutcome);
  });
});
