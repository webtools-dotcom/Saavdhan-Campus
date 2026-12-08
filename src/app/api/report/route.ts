/**
 * POST /api/report. `text` mode runs the Gemini agent; `form` mode (offline taps) records the same
 * facts with no model. Either way the incident is logged and the reporter gets a case reference.
 * Model failures return 503 `model_unavailable` so the UI can switch to the form.
 */
import { stateFor } from "@/lib/campus/nmiet";
import { type ReportResponse, ReportRequestSchema } from "@/lib/campus/contracts";
import { isoDate } from "@/lib/campus/activity";
import { createIncident, newCaseRef, sameDogMatches } from "@/lib/campus/incident";
import { buildCarePlan, isSafeExplanation, ruleSteps } from "@/lib/saavdhan/guidance";
import { AgentError } from "@/lib/server/agent";
import { GeminiUnavailableError, ModelOutputError } from "@/lib/server/gemini";
import { clientIp, isCrossOrigin, jsonError, readJsonBody } from "@/lib/server/http";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { reportWithAgent } from "@/lib/server/saavdhan-agent";
import { getStore } from "@/lib/server/store";

const NO_STORE = { "Cache-Control": "no-store" };

const OTHER_STEPS = [
  "Keep your distance; do not run, shout or try to feed or catch the dog.",
  "Warn others nearby and avoid the area for now.",
  "The nodal officer has been alerted through this report.",
];

export async function POST(request: Request): Promise<Response> {
  if (isCrossOrigin(request)) return jsonError("forbidden", 403);
  try {
    const limit = checkRateLimit(`report:${clientIp(request)}`);
    if (!limit.ok) {
      return jsonError("rate_limited", 429, { "Retry-After": String(limit.retryAfterSec) });
    }
    const body = await readJsonBody(request);
    if (!body.ok) return jsonError(body.code, body.code === "payload_too_large" ? 413 : 400);
    const parsed = ReportRequestSchema.safeParse(body.body);
    if (!parsed.success) return jsonError("invalid_request", 400);

    const req = parsed.data;
    const store = getStore();
    const all = await store.read();
    // Same-dog matching only looks at reports from the same campus.
    const state = stateFor(all, req.campus ?? "demo");
    const now = new Date();
    const today = isoDate(now.toISOString());

    let facts;
    let care;
    let explanation: ReportResponse["explanation"];
    let agent: ReportResponse["agent"] = null;

    if (req.mode === "form") {
      facts = { kind: req.kind, exposure: req.exposure, dog: req.dog };
      care = req.exposure ? buildCarePlan(req.exposure, today) : null;
      explanation = {
        source: "rules",
        language: "en",
        summary: null,
        nextSteps: care ? ruleSteps(care.assessment) : OTHER_STEPS,
      };
    } else {
      let result;
      try {
        result = await reportWithAgent(req.text, {
          day0: today,
          countSameDog: (dog) => sameDogMatches(state, req.zone, req.dog ?? dog, today).length,
        });
      } catch (err) {
        if (
          err instanceof GeminiUnavailableError ||
          err instanceof ModelOutputError ||
          err instanceof AgentError
        ) {
          return jsonError("model_unavailable", 503);
        }
        throw err;
      }
      facts = { ...result.facts, dog: req.dog ?? result.facts.dog };
      care = result.care;
      const text = [result.explanation.summary, ...result.explanation.nextSteps].join(" ");
      explanation =
        care && !isSafeExplanation(text, care.assessment)
          ? {
              source: "rules",
              language: "en",
              summary: null,
              nextSteps: ruleSteps(care.assessment),
            }
          : { source: "gemini", ...result.explanation };
      agent = {
        model: result.run.model,
        turns: result.run.turns,
        latencyMs: result.run.latencyMs,
        promptTokens: result.run.usage.promptTokens,
        outputTokens: result.run.usage.outputTokens,
        steps: result.run.steps.map(({ tool, ok, ms }) => ({ tool, ok, ms })),
      };
    }

    const created = createIncident({
      id: crypto.randomUUID(),
      caseRef: newCaseRef(new Set(all.incidents.map((i) => i.caseRef))),
      now,
      kind: facts.kind,
      zone: req.zone,
      reporter: req.reporter,
      dog: facts.dog,
      care,
      source: req.mode === "text" ? "gemini" : "form",
    });
    const incident = req.campus === "nmiet" ? { ...created, campus: "nmiet" as const } : created;
    const sameDogReports = sameDogMatches(state, req.zone, facts.dog, today).length;
    await store.addIncident(incident);

    const res: ReportResponse = {
      caseRef: incident.caseRef,
      kind: incident.kind,
      zone: incident.zone,
      reportedAt: incident.reportedAt,
      care,
      explanation,
      sameDogReports,
      agent,
    };
    return Response.json(res, { status: 201, headers: NO_STORE });
  } catch (err) {
    console.error("report_route", err instanceof Error ? err.name : "unknown");
    return jsonError("internal_error", 500);
  }
}
