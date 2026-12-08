/**
 * POST /api/officer: the nodal officer records what was done (municipality told, dose taken, dog
 * moved to a shelter, case closed, inspection done) or resets the demo campus. Guarded by the OFFICER_PIN environment
 * variable, sent in the `x-officer-pin` header. Returns the recomputed dashboard.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { OfficerActionSchema, applyToIncident } from "@/lib/campus/actions";
import { buildDashboard } from "@/lib/campus/dashboard";
import { stateFor } from "@/lib/campus/nmiet";
import { isoDate } from "@/lib/campus/activity";
import { ZONES } from "@/lib/campus/zones";
import { clientIp, isCrossOrigin, jsonError, readJsonBody } from "@/lib/server/http";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { getStore } from "@/lib/server/store";

const sha = (s: string) => createHash("sha256").update(s).digest();

/** Constant-time PIN check; with no OFFICER_PIN configured, nobody can act. */
function pinOk(request: Request): boolean {
  const expected = process.env.OFFICER_PIN;
  const given = request.headers.get("x-officer-pin");
  if (!expected || !given) return false;
  return timingSafeEqual(sha(given), sha(expected));
}

export async function POST(request: Request): Promise<Response> {
  if (isCrossOrigin(request)) return jsonError("forbidden", 403);
  // Rate limit before the PIN check, so the PIN cannot be guessed quickly.
  const limit = checkRateLimit(`officer:${clientIp(request)}`);
  if (!limit.ok) {
    return jsonError("rate_limited", 429, { "Retry-After": String(limit.retryAfterSec) });
  }
  if (!pinOk(request)) return jsonError("unauthorized", 401);
  try {
    const body = await readJsonBody(request);
    if (!body.ok) return jsonError(body.code, body.code === "payload_too_large" ? 413 : 400);
    const parsed = OfficerActionSchema.safeParse(body.body);
    if (!parsed.success) return jsonError("invalid_request", 400);

    const action = parsed.data;
    const store = getStore();
    const now = new Date();
    const nowIso = now.toISOString();

    if (action.action === "reset_demo") {
      await store.reset();
    } else if (action.action === "log_inspection") {
      await store.addInspection({
        id: crypto.randomUUID(),
        date: isoDate(nowIso),
        zonesChecked: action.zonesChecked ?? ZONES.map((z) => z.id),
        issuesFound: action.issuesFound,
      });
    } else if (action.action === "dog_outcome") {
      for (const id of action.incidentIds) {
        await store.updateIncident(id, (i) =>
          i.kind === "sighting" ? i : { ...i, dogOutcome: action.outcome },
        );
      }
    } else {
      const current = (await store.read()).incidents.find((i) => i.id === action.incidentId);
      const next = current ? applyToIncident(current, action, nowIso) : null;
      if (!next) return jsonError("invalid_request", 400);
      await store.updateIncident(next.id, () => next);
    }

    return Response.json(buildDashboard(stateFor(await store.read(), "demo"), now), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("officer_route", err instanceof Error ? err.name : "unknown");
    return jsonError("internal_error", 500);
  }
}
