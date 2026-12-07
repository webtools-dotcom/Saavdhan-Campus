/**
 * Bounded Gemini function-calling agent. The model only chooses which tool to call and with what
 * arguments; every argument is Zod-validated and every result comes from our own code. The loop
 * ends when the model calls the `finish` tool with valid arguments.
 */
import { FunctionCallingConfigMode, type Content, type Part } from "@google/genai";
import { z } from "zod";
import {
  GeminiUnavailableError,
  ModelOutputError,
  SAFETY_SETTINGS,
  geminiClient,
  toGeminiSchema,
  usageOf,
  withRetry,
  type GeminiUsage,
} from "./gemini";

type ToolOutcome = { ok: true; value: unknown } | { ok: false; error: string };

export interface AgentTool {
  name: string;
  description: string;
  jsonSchema: Record<string, unknown>;
  execute: (rawArgs: unknown) => Promise<ToolOutcome>;
}

/** Wraps typed code as a tool. Invalid arguments are returned to the model so it can self-correct. */
export function defineTool<A>(spec: {
  name: string;
  description: string;
  parameters: z.ZodType<A>;
  run: (args: A) => unknown;
}): AgentTool {
  return {
    name: spec.name,
    description: spec.description,
    jsonSchema: toGeminiSchema(spec.parameters),
    execute: async (rawArgs) => {
      const parsed = spec.parameters.safeParse(rawArgs);
      if (!parsed.success) return { ok: false, error: z.prettifyError(parsed.error) };
      try {
        return { ok: true, value: await spec.run(parsed.data) };
      } catch {
        // Never forward internal error details to the model.
        return { ok: false, error: "tool_failed" };
      }
    },
  };
}

interface AgentStep {
  turn: number;
  tool: string;
  ok: boolean;
  ms: number;
  error?: string;
}

export interface AgentResult<F> {
  final: F;
  steps: AgentStep[];
  usage: GeminiUsage;
  turns: number;
  model: string;
  latencyMs: number;
}

export class AgentError extends Error {}

export async function runAgent<F>(opts: {
  system: string;
  prompt: string;
  tools: AgentTool[];
  finish: { name: string; description: string; parameters: z.ZodType<F> };
  maxTurns?: number;
  callTimeoutMs?: number;
  totalTimeoutMs?: number;
}): Promise<AgentResult<F>> {
  const { ai, models } = geminiClient();
  const maxTurns = opts.maxTurns ?? 6;
  const deadline = Date.now() + (opts.totalTimeoutMs ?? 45_000);
  const start = performance.now();

  const toolsByName = new Map(opts.tools.map((t) => [t.name, t]));
  const declarations = [
    ...opts.tools.map((t) => ({
      name: t.name,
      description: t.description,
      parametersJsonSchema: t.jsonSchema,
    })),
    {
      name: opts.finish.name,
      description: opts.finish.description,
      parametersJsonSchema: toGeminiSchema(opts.finish.parameters),
    },
  ];

  const contents: Content[] = [{ role: "user", parts: [{ text: opts.prompt }] }];
  const steps: AgentStep[] = [];
  const usage: GeminiUsage = { promptTokens: 0, outputTokens: 0 };
  let model = models[0] ?? "";

  for (let turn = 1; turn <= maxTurns; turn++) {
    if (Date.now() > deadline) throw new GeminiUnavailableError("timeout");

    // Once a turn succeeds on the fallback model, stay on it.
    const turnModels = models.slice(models.indexOf(model));
    const res = await withRetry(turnModels, (m) =>
      ai.models.generateContent({
        model: m,
        contents: [...contents],
        config: {
          systemInstruction: opts.system,
          tools: [{ functionDeclarations: declarations }],
          toolConfig: { functionCallingConfig: { mode: FunctionCallingConfigMode.ANY } },
          temperature: 0.2,
          safetySettings: SAFETY_SETTINGS,
          abortSignal: AbortSignal.timeout(opts.callTimeoutMs ?? 15_000),
        },
      }),
    );
    model = res.model;
    const response = res.value;
    const turnUsage = usageOf(response);
    usage.promptTokens += turnUsage.promptTokens;
    usage.outputTokens += turnUsage.outputTokens;

    const calls = response.functionCalls ?? [];
    const modelContent = response.candidates?.[0]?.content;
    if (calls.length === 0 || !modelContent) throw new ModelOutputError("no_tool_call");
    // Keep the model's own turn verbatim: it carries thought signatures the next turn needs.
    contents.push(modelContent);

    const responses: Part[] = [];
    for (const call of calls) {
      const name = call.name ?? "";
      const t0 = performance.now();

      if (name === opts.finish.name) {
        const parsed = opts.finish.parameters.safeParse(call.args);
        const ms = Math.round(performance.now() - t0);
        if (parsed.success) {
          steps.push({ turn, tool: name, ok: true, ms });
          return {
            final: parsed.data,
            steps,
            usage,
            turns: turn,
            model,
            latencyMs: Math.round(performance.now() - start),
          };
        }
        const error = z.prettifyError(parsed.error);
        steps.push({ turn, tool: name, ok: false, ms, error: "invalid_arguments" });
        responses.push({ functionResponse: { id: call.id, name, response: { error } } });
        continue;
      }

      const tool = toolsByName.get(name);
      const outcome: ToolOutcome = tool
        ? await tool.execute(call.args ?? {})
        : { ok: false, error: `unknown_tool: ${name}` };
      steps.push({
        turn,
        tool: name,
        ok: outcome.ok,
        ms: Math.round(performance.now() - t0),
        ...(outcome.ok ? {} : { error: tool ? "invalid_arguments" : "unknown_tool" }),
      });
      responses.push({
        functionResponse: {
          id: call.id,
          name,
          response: outcome.ok ? { result: outcome.value } : { error: outcome.error },
        },
      });
    }
    contents.push({ role: "user", parts: responses });
  }

  throw new AgentError("turn_budget_exhausted");
}
