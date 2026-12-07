import type * as GenAI from "@google/genai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  GeminiUnavailableError,
  ModelOutputError,
  backoff,
  generateJson,
  toGeminiSchema,
} from "./gemini";

const mockGenerateContent = vi.fn();

vi.mock("@google/genai", async (importOriginal) => {
  return {
    ...(await importOriginal<typeof GenAI>()),
    GoogleGenAI: class {
      models = {
        generateContent: mockGenerateContent,
      };
    },
  };
});

const testSchema = z.object({
  name: z.string(),
  count: z.number(),
});

describe("gemini client", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(backoff, "sleep").mockResolvedValue();
    process.env.GEMINI_API_KEY = "test-key";
  });

  it("throws missing_key without an api key", async () => {
    delete process.env.GEMINI_API_KEY;
    await expect(
      generateJson({ system: "sys", prompt: "prompt", schema: testSchema }),
    ).rejects.toThrowError(new GeminiUnavailableError("missing_key"));
  });

  it("parses valid structured output and reports usage", async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({ name: "sales", count: 42 }),
      usageMetadata: { promptTokenCount: 15, candidatesTokenCount: 25 },
    });

    const res = await generateJson({
      system: "sys",
      prompt: "prompt",
      schema: testSchema,
    });

    expect(res.data).toEqual({ name: "sales", count: 42 });
    expect(res.usage).toEqual({ promptTokens: 15, outputTokens: 25 });
    expect(res.attempts).toBe(1);
    expect(res.model).toBe("gemini-3.5-flash-lite");
    expect(res.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it("sends safety settings that block only high-probability harm", async () => {
    mockGenerateContent.mockResolvedValueOnce({ text: JSON.stringify({ name: "a", count: 1 }) });
    await generateJson({ system: "sys", prompt: "prompt", schema: testSchema });
    const call = mockGenerateContent.mock.calls[0]?.[0] as {
      config: { safetySettings: { category: string; threshold: string }[] };
    };
    expect(call.config.safetySettings).toHaveLength(4);
    expect(call.config.safetySettings.every((s) => s.threshold === "BLOCK_ONLY_HIGH")).toBe(true);
  });

  it("retries on 429 then succeeds", async () => {
    mockGenerateContent.mockRejectedValueOnce({ status: 429 }).mockResolvedValueOnce({
      text: JSON.stringify({ name: "retried", count: 99 }),
      usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 20 },
    });

    const res = await generateJson({
      system: "sys",
      prompt: "prompt",
      schema: testSchema,
    });

    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
    expect(res.attempts).toBe(2);
    expect(res.data.name).toBe("retried");
    expect(backoff.sleep).toHaveBeenCalledTimes(1);
  });

  it("gives up after max attempts with rate_limited", async () => {
    mockGenerateContent
      .mockRejectedValueOnce({ status: 429 })
      .mockRejectedValueOnce({ status: 429 })
      .mockRejectedValueOnce({ status: 429 });

    await expect(
      generateJson({
        system: "sys",
        prompt: "prompt",
        schema: testSchema,
        maxAttempts: 3,
      }),
    ).rejects.toThrowError(new GeminiUnavailableError("rate_limited"));

    expect(mockGenerateContent).toHaveBeenCalledTimes(3);
    expect(backoff.sleep).toHaveBeenCalledTimes(2);
  });

  it("does not retry on 400", async () => {
    mockGenerateContent.mockRejectedValueOnce({ status: 400 });

    await expect(
      generateJson({
        system: "sys",
        prompt: "prompt",
        schema: testSchema,
      }),
    ).rejects.toThrowError(new GeminiUnavailableError("upstream_error"));

    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
    expect(backoff.sleep).not.toHaveBeenCalled();
  });

  it("throws ModelOutputError on schema-invalid output", async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({ name: "missing-count" }),
    });

    await expect(
      generateJson({
        system: "sys",
        prompt: "prompt",
        schema: testSchema,
      }),
    ).rejects.toThrowError(new ModelOutputError("invalid_output"));
  });

  it("toGeminiSchema has no $schema key", () => {
    const s = toGeminiSchema(testSchema);
    expect(s).not.toHaveProperty("$schema");
    expect(s.type).toBe("object");
  });
});

describe("gemini client fallback and parsing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(backoff, "sleep").mockResolvedValue();
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_MODEL = "primary";
    process.env.GEMINI_FALLBACK_MODEL = "backup";
  });

  it("retries on the fallback model after the primary is exhausted", async () => {
    mockGenerateContent
      .mockRejectedValueOnce({ status: 429 })
      .mockRejectedValueOnce({ status: 429 })
      .mockRejectedValueOnce({ status: 429 })
      .mockResolvedValueOnce({ text: JSON.stringify({ name: "ok", count: 1 }) });

    const res = await generateJson({ system: "s", prompt: "p", schema: testSchema });

    expect(res.model).toBe("backup");
    expect(res.attempts).toBe(4);
  });

  it("reports a timeout when every attempt times out", async () => {
    mockGenerateContent.mockRejectedValue({ name: "TimeoutError" });

    await expect(
      generateJson({ system: "s", prompt: "p", schema: testSchema, maxAttempts: 1 }),
    ).rejects.toThrowError(new GeminiUnavailableError("timeout"));
  });

  it("throws ModelOutputError when the reply is not JSON", async () => {
    mockGenerateContent.mockResolvedValueOnce({ text: "not json" });

    await expect(
      generateJson({ system: "s", prompt: "p", schema: testSchema }),
    ).rejects.toThrowError(ModelOutputError);
  });
});
