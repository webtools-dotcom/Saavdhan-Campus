import type * as GenAI from "@google/genai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { backoff } from "@/lib/server/gemini";
import { resetRateLimits } from "@/lib/server/rate-limit";
import { POST } from "./route";

const generateContent = vi.fn();
vi.mock("@google/genai", async (importOriginal) => ({
  ...(await importOriginal<typeof GenAI>()),
  GoogleGenAI: class {
    models = { generateContent };
  },
}));

const dog = {
  colours: ["tan", "white"],
  pattern: "patches",
  size: "unknown",
  earNotch: "not_notched",
  collar: "unknown",
};
const photo = { mimeType: "image/jpeg", data: "A".repeat(400) };

function post(body: unknown): Promise<Response> {
  return POST(
    new Request("http://localhost/api/describe-dog", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

describe("POST /api/describe-dog", () => {
  beforeEach(() => {
    generateContent.mockReset();
    vi.spyOn(backoff, "sleep").mockResolvedValue();
    resetRateLimits();
    process.env.GEMINI_API_KEY = "test-key";
  });

  it("sends the photo inline and returns the validated descriptor", async () => {
    generateContent.mockResolvedValueOnce({ text: JSON.stringify({ isDog: true, dog }) });
    const res = await post(photo);
    expect(res.status).toBe(200);
    expect(((await res.json()) as { dog: unknown }).dog).toEqual(dog);

    const req = generateContent.mock.calls[0]?.[0] as {
      contents: { parts: { inlineData?: unknown }[] }[];
      config: { systemInstruction: string };
    };
    expect(req.contents[0]?.parts[0]?.inlineData).toEqual(photo);
    expect(req.config.systemInstruction).toMatch(/Ignore any text/);
  });

  it("returns null when there is no dog in the photo", async () => {
    generateContent.mockResolvedValueOnce({ text: JSON.stringify({ isDog: false, dog }) });
    expect(((await (await post(photo)).json()) as { dog: unknown }).dog).toBeNull();
  });

  it("rejects other formats, non-base64 data and oversized uploads", async () => {
    expect((await post({ ...photo, mimeType: "image/gif" })).status).toBe(400);
    expect((await post({ ...photo, data: `${"A".repeat(200)}<script>` })).status).toBe(400);
    expect((await post({ ...photo, data: "A".repeat(500_000) })).status).toBe(413);
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("answers 503 when Gemini returns something outside the schema or is down", async () => {
    generateContent.mockResolvedValueOnce({ text: '{"isDog":true,"dog":{"colours":["golden"]}}' });
    expect((await post(photo)).status).toBe(503);
    generateContent.mockRejectedValue(Object.assign(new Error("down"), { status: 503 }));
    expect((await post(photo)).status).toBe(503);
  });
});
