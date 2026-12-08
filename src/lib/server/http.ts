/** HTTP helpers for route handlers: body size cap, JSON parsing, client IP and generic errors. */
const MAX_BODY_BYTES = 32_768;

export type ApiErrorCode =
  | "invalid_request"
  | "payload_too_large"
  | "rate_limited"
  | "model_unavailable"
  | "unauthorized"
  | "forbidden"
  | "internal_error";

export function jsonError(code: ApiErrorCode, status: number, headers?: HeadersInit): Response {
  const resHeaders = new Headers(headers);
  if (!resHeaders.has("Cache-Control")) {
    resHeaders.set("Cache-Control", "no-store");
  }
  return Response.json({ error: code }, { status, headers: resHeaders });
}

/**
 * True when a browser sends the request from another site, which would let any page spend this
 * app's Gemini quota or post fake reports (CSRF-style). Requests with no Origin header (curl, the
 * smoke test, same-origin GETs) are not cross-origin.
 */
export function isCrossOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("host") ?? new URL(request.url).host;
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

export function clientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) {
      return first.slice(0, 64);
    }
  }

  const xri = request.headers.get("x-real-ip");
  if (xri) {
    const trimmed = xri.trim();
    if (trimmed) {
      return trimmed.slice(0, 64);
    }
  }

  return "unknown";
}

export async function readJsonBody(
  request: Request,
  maxBytes = MAX_BODY_BYTES,
): Promise<
  | { ok: true; body: unknown; bytes: number }
  | { ok: false; code: "invalid_request" | "payload_too_large" }
> {
  const contentLength = request.headers.get("content-length");
  if (contentLength) {
    const len = Number.parseInt(contentLength, 10);
    if (Number.isFinite(len) && len > maxBytes) {
      return { ok: false, code: "payload_too_large" };
    }
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    return { ok: false, code: "invalid_request" };
  }

  const bytes = new TextEncoder().encode(text).length;
  if (bytes > maxBytes) {
    return { ok: false, code: "payload_too_large" };
  }

  try {
    const body: unknown = JSON.parse(text);
    return { ok: true, body, bytes };
  } catch {
    return { ok: false, code: "invalid_request" };
  }
}
