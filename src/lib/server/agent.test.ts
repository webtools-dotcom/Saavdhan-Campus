import type * as GenAI from "@google/genai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AgentError, defineTool, runAgent } from "./agent";
import { GeminiUnavailableError, ModelOutputError, backoff } from "./gemini";

const generateContent = vi.fn();

vi.mock("@google/genai", async (importOriginal) => {
  const real = await importOriginal<typeof GenAI>();
  return {
    FunctionCallingConfigMode: real.FunctionCallingConfigMode,
    GoogleGenAI: class {
      models = { generateContent };
    },
  };
});

interface Call {
  name: string;
  args?: unknown;
  id?: string;
}

/** A model turn that calls the given tools, shaped like the SDK response. */
function turn(calls: Call[], tokens = { in: 10, out: 5 }) {
  return {
    functionCalls: calls,
    candidates: [{ content: { role: "model", parts: calls.map((c) => ({ functionCall: c })) } }],
    usageMetadata: { promptTokenCount: tokens.in, candidatesTokenCount: tokens.out },
  };
}

const double = defineTool({
  name: "double",
  description: "Doubles a number",
  parameters: z.object({ n: z.number() }),
  run: ({ n }) => ({ doubled: n * 2 }),
});

const boom = defineTool({
  name: "boom",
  description: "Always throws",
  parameters: z.object({}),
  run: () => {
    throw new Error("secret internal detail");
  },
});

const finish = {
  name: "finish",
  description: "Return the answer",
  parameters: z.object({ answer: z.string().min(1) }),
};

const base = { system: "sys", prompt: "go", tools: [double, boom], finish };

/** The function responses the agent sent back to the model on a given call. */
function sentResponses(callIndex: number) {
  const req = generateContent.mock.calls[callIndex]?.[0] as {
    contents: { role: string; parts: { functionResponse?: { response: unknown } }[] }[];
  };
  const last = req.contents.at(-1);
  return last?.parts.map((p) => p.functionResponse?.response);
}

describe("runAgent", () => {
  beforeEach(() => {
    generateContent.mockReset();
    vi.spyOn(backoff, "sleep").mockResolvedValue();
    process.env.GEMINI_API_KEY = "test-key";
    delete process.env.GEMINI_MODEL;
    delete process.env.GEMINI_FALLBACK_MODEL;
  });

  it("runs a tool, feeds the result back and returns the validated finish arguments", async () => {
    generateContent
      .mockResolvedValueOnce(turn([{ name: "double", args: { n: 21 }, id: "c1" }]))
      .mockResolvedValueOnce(
        turn([{ name: "finish", args: { answer: "42" } }], { in: 30, out: 7 }),
      );

    const res = await runAgent(base);

    expect(res.final).toEqual({ answer: "42" });
    expect(res.turns).toBe(2);
    expect(res.steps.map((s) => [s.tool, s.ok])).toEqual([
      ["double", true],
      ["finish", true],
    ]);
    expect(res.usage).toEqual({ promptTokens: 40, outputTokens: 12 });
    expect(sentResponses(1)).toEqual([{ result: { doubled: 42 } }]);
  });

  it("returns invalid tool arguments to the model so it can self-correct", async () => {
    generateContent
      .mockResolvedValueOnce(turn([{ name: "double", args: { n: "twenty" } }]))
      .mockResolvedValueOnce(turn([{ name: "double", args: { n: 20 } }]))
      .mockResolvedValueOnce(turn([{ name: "finish", args: { answer: "40" } }]));

    const res = await runAgent(base);

    expect(res.steps[0]).toMatchObject({ tool: "double", ok: false, error: "invalid_arguments" });
    expect(JSON.stringify(sentResponses(1))).toContain("error");
    expect(res.final.answer).toBe("40");
  });

  it("rejects unknown tools without running anything", async () => {
    generateContent
      .mockResolvedValueOnce(turn([{ name: "delete_everything", args: {} }]))
      .mockResolvedValueOnce(turn([{ name: "finish", args: { answer: "ok" } }]));

    const res = await runAgent(base);

    expect(res.steps[0]).toMatchObject({ ok: false, error: "unknown_tool" });
    expect(sentResponses(1)).toEqual([{ error: "unknown_tool: delete_everything" }]);
  });

  it("never forwards internal tool errors to the model", async () => {
    generateContent
      .mockResolvedValueOnce(turn([{ name: "boom", args: {} }]))
      .mockResolvedValueOnce(turn([{ name: "finish", args: { answer: "ok" } }]));

    await runAgent(base);

    expect(JSON.stringify(sentResponses(1))).not.toContain("secret internal detail");
    expect(sentResponses(1)).toEqual([{ error: "tool_failed" }]);
  });

  it("keeps going when the finish arguments are invalid", async () => {
    generateContent
      .mockResolvedValueOnce(turn([{ name: "finish", args: { answer: "" } }]))
      .mockResolvedValueOnce(turn([{ name: "finish", args: { answer: "fixed" } }]));

    const res = await runAgent(base);

    expect(res.steps[0]).toMatchObject({ tool: "finish", ok: false });
    expect(res.final.answer).toBe("fixed");
  });

  it("stops after the turn budget", async () => {
    generateContent.mockResolvedValue(turn([{ name: "double", args: { n: 1 } }]));

    await expect(runAgent({ ...base, maxTurns: 3 })).rejects.toThrowError(AgentError);
    expect(generateContent).toHaveBeenCalledTimes(3);
  });

  it("fails when the model returns no tool call", async () => {
    generateContent.mockResolvedValueOnce({ text: "hello", candidates: [] });

    await expect(runAgent(base)).rejects.toThrowError(ModelOutputError);
  });

  it("fails fast when the total deadline has passed", async () => {
    await expect(runAgent({ ...base, totalTimeoutMs: -1 })).rejects.toThrowError(
      new GeminiUnavailableError("timeout"),
    );
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("switches to the fallback model and stays on it", async () => {
    process.env.GEMINI_MODEL = "primary";
    process.env.GEMINI_FALLBACK_MODEL = "backup";
    generateContent
      .mockRejectedValueOnce({ status: 503 })
      .mockRejectedValueOnce({ status: 503 })
      .mockRejectedValueOnce({ status: 503 })
      .mockResolvedValueOnce(turn([{ name: "double", args: { n: 1 } }]))
      .mockResolvedValueOnce(turn([{ name: "finish", args: { answer: "2" } }]));

    const res = await runAgent(base);

    const usedModels = generateContent.mock.calls.map((c) => (c[0] as { model: string }).model);
    expect(usedModels).toEqual(["primary", "primary", "primary", "backup", "backup"]);
    expect(res.model).toBe("backup");
  });
});
