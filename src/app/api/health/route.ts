/** Liveness probe for Cloud Run and the smoke test. No secrets, no data. */
export function GET(): Response {
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
