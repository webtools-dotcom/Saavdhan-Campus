/** Server-only Gemini client: schema-constrained JSON output, timeouts, retry with backoff and a fallback model. */
import { GoogleGenAI, HarmBlockThreshold, HarmCategory, type SafetySetting } from "@google/genai";
import { z } from "zod";

export class GeminiUnavailableError extends Error {}
export class ModelOutputError extends Error {}

export interface GeminiUsage {
  promptTokens: number;
  outputTokens: number;
}

export interface GeminiResult<T> {
  data: T;
  usage: GeminiUsage;
  latencyMs: number;
  attempts: number;
  model: string;
}

export const backoff = {
  sleep: (ms: number) => new Promise<void>((r) => setTimeout(r, ms)),
};

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
/**
 * Blocks only high-probability harmful output. Dog-bite reports describe wounds and blood, so a
 * stricter "dangerous content" filter would refuse real medical reports.
 */
export const SAFETY_SETTINGS: SafetySetting[] = [
  HarmCategory.HARM_CATEGORY_HARASSMENT,
  HarmCategory.HARM_CATEGORY_HATE_SPEECH,
  HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
  HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
].map((category) => ({ category, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH }));

const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

export function toGeminiSchema(schema: z.ZodType): Record<string, unknown> {
  const s = z.toJSONSchema(schema, { io: "input" }) as Record<string, unknown>;
  delete s.$schema;
  return s;
}

/** Reads env at request time so builds never need secrets. */
export function geminiClient(): { ai: GoogleGenAI; models: string[] } {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey?.trim()) throw new GeminiUnavailableError("missing_key");
  const primary = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const fallback = process.env.GEMINI_FALLBACK_MODEL;
  const models = fallback && fallback !== primary ? [primary, fallback] : [primary];
  return { ai: new GoogleGenAI({ apiKey }), models };
}

function errorInfo(err: unknown): { status?: number; timeout: boolean } {
  const e = err as { status?: unknown; name?: unknown };
  const status = typeof e?.status === "number" ? e.status : undefined;
  const timeout = e?.name === "AbortError" || e?.name === "TimeoutError";
  return { status, timeout };
}

/**
 * Runs one model call with retries on 429/5xx/timeouts, then once more on the fallback model.
 * Any other error fails fast. Never leaks the key or prompt into the thrown message.
 */
export async function withRetry<T>(
  models: string[],
  call: (model: string) => Promise<T>,
  maxAttempts = 3,
): Promise<{ value: T; attempts: number; model: string }> {
  let attempts = 0;
  let last: { status?: number; timeout: boolean } = { timeout: false };
  for (const model of models) {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      attempts++;
      try {
        return { value: await call(model), attempts, model };
      } catch (err) {
        if (err instanceof ModelOutputError) throw err;
        last = errorInfo(err);
        const retryable =
          last.timeout || (last.status !== undefined && RETRYABLE_STATUS.has(last.status));
        if (!retryable) throw new GeminiUnavailableError("upstream_error");
        if (attempt < maxAttempts) {
          await backoff.sleep(400 * 2 ** (attempt - 1) + Math.floor(Math.random() * 200));
        }
      }
    }
  }
  if (last.status === 429) throw new GeminiUnavailableError("rate_limited");
  if (last.timeout) throw new GeminiUnavailableError("timeout");
  throw new GeminiUnavailableError("upstream_error");
}

export async function generateJson<T>(opts: {
  system: string;
  prompt: string;
  /** Optional inline image (base64), sent before the prompt text. */
  image?: { mimeType: string; data: string };
  schema: z.ZodType<T>;
  timeoutMs?: number;
  maxAttempts?: number;
}): Promise<GeminiResult<T>> {
  const { ai, models } = geminiClient();
  const startTime = performance.now();

  const { value, attempts, model } = await withRetry(
    models,
    async (m) => {
      const response = await ai.models.generateContent({
        model: m,
        contents: opts.image
          ? [{ role: "user", parts: [{ inlineData: opts.image }, { text: opts.prompt }] }]
          : opts.prompt,
        config: {
          systemInstruction: opts.system,
          responseMimeType: "application/json",
          responseJsonSchema: toGeminiSchema(opts.schema),
          temperature: 0.2,
          maxOutputTokens: 2048,
          safetySettings: SAFETY_SETTINGS,
          abortSignal: AbortSignal.timeout(opts.timeoutMs ?? 15_000),
        },
      });
      let raw: unknown;
      try {
        raw = JSON.parse(response.text ?? "");
      } catch {
        throw new ModelOutputError("invalid_output");
      }
      const parsed = opts.schema.safeParse(raw);
      if (!parsed.success) throw new ModelOutputError("invalid_output");
      return { data: parsed.data, usage: usageOf(response) };
    },
    opts.maxAttempts,
  );

  return {
    data: value.data,
    usage: value.usage,
    latencyMs: Math.round(performance.now() - startTime),
    attempts,
    model,
  };
}

export function usageOf(response: {
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
}): GeminiUsage {
  return {
    promptTokens: response.usageMetadata?.promptTokenCount ?? 0,
    outputTokens: response.usageMetadata?.candidatesTokenCount ?? 0,
  };
}
