/**
 * GET /api/campus: the nodal officer's dashboard, computed from the incident log. The log holds
 * case references only, no names or phone numbers, so reading it exposes no personal data.
 */
import { buildDashboard } from "@/lib/campus/dashboard";
import { stateFor } from "@/lib/campus/nmiet";
import { demoState } from "@/lib/campus/sample";
import { clientIp, jsonError } from "@/lib/server/http";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { getStore } from "@/lib/server/store";

export async function GET(request: Request): Promise<Response> {
  // Reading request headers makes this handler dynamic, so the log is never cached. Kept outside
  // the try block so Next.js's own dynamic-rendering signal is not caught and logged as an error.
  // The dashboard polls every 5 s (12/min per tab), and a venue or campus Wi-Fi puts many devices
  // behind one IP, so this read-only route allows 120/min instead of the default 20.
  const limit = checkRateLimit(`campus:${clientIp(request)}`, Date.now(), 120);
  if (!limit.ok) {
    return jsonError("rate_limited", 429, { "Retry-After": String(limit.retryAfterSec) });
  }
  try {
    const params = new URL(request.url).searchParams;
    const campus = params.get("campus") === "nmiet" ? "nmiet" : "demo";
    const now = new Date();
    // ?campus=nmiet shows only real pilot reports; &sample=1 shows clearly labelled sample data
    // on the pilot map instead, so the feature can be shown before real reports exist.
    const state =
      campus === "nmiet" && params.get("sample") === "1"
        ? demoState(now)
        : stateFor(await getStore().read(), campus);
    return Response.json(buildDashboard(state, now), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("campus_route", err instanceof Error ? err.name : "unknown");
    return jsonError("internal_error", 500);
  }
}
