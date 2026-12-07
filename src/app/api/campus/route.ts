/**
 * GET /api/campus: the nodal officer's dashboard, computed from the incident log. The log holds
 * case references only, no names or phone numbers, so reading it exposes no personal data.
 */
import { buildDashboard } from "@/lib/campus/dashboard";
import { clientIp, jsonError } from "@/lib/server/http";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { getStore } from "@/lib/server/store";

// Reading request headers (rate limit) makes this handler dynamic, so the log is never cached.
export async function GET(request: Request): Promise<Response> {
  try {
    const limit = checkRateLimit(`campus:${clientIp(request)}`);
    if (!limit.ok) {
      return jsonError("rate_limited", 429, { "Retry-After": String(limit.retryAfterSec) });
    }
    const state = await getStore().read();
    return Response.json(buildDashboard(state, new Date()), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("campus_route", err instanceof Error ? err.name : "unknown");
    return jsonError("internal_error", 500);
  }
}
