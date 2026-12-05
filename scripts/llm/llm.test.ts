/**
 * The adapters and the chain, against replies recorded from the live providers
 * on 2026-12-02 (shape only, short text). No network.
 */
import { describe, expect, it } from "vitest";
import { chain, chainFromEnv } from "./chain";
import { MODE_TOKENS, writeMode } from "./modes";
import { classify, gemini, geminiText, openAiCompatible, openAiText } from "./providers";
import {
  LlmExhaustedError,
  LlmRateLimitError,
  LlmServiceError,
  type Fetch,
  type LlmClient,
} from "./types";

const reply =
  (status: number, body: unknown): Fetch =>
  async () =>
    new Response(typeof body === "string" ? body : JSON.stringify(body), { status });

const OPENCODE_MISTRAL = {
  choices: [
    {
      message: {
        role: "assistant",
        content: [
          { type: "thinking", thinking: [{ type: "text", text: "The user wants ok." }] },
          { type: "text", text: "ok" },
        ],
      },
    },
  ],
};
const OPENCODE_HAIKU = { choices: [{ message: { role: "assistant", content: "ok" } }] };
const GROQ_GPT_OSS = {
  choices: [{ message: { role: "assistant", content: "ok", reasoning: "User says reply ok." } }],
};
const GEMINI_OK = {
  candidates: [
    {
      content: { role: "model", parts: [{ text: "ok", thoughtSignature: "abc" }] },
      finishReason: "STOP",
    },
  ],
};

describe("reply shapes come out as plain text", () => {
  it("keeps only the text parts of an OpenCode parts list", () => {
    expect(openAiText(OPENCODE_MISTRAL.choices[0]?.message.content)).toBe("ok");
  });
  it("passes a plain string through", () => {
    expect(openAiText("  ok \n")).toBe("ok");
  });
  it("never returns Groq's reasoning field", async () => {
    const client = openAiCompatible({
      provider: "groq",
      baseUrl: "https://x",
      model: "m",
      apiKey: "k",
      fetcher: reply(200, GROQ_GPT_OSS),
    });
    expect((await client.generate({ prompt: "p" })).text).toBe("ok");
  });
  it("reads Gemini candidates and parts, skipping thought parts", () => {
    expect(geminiText(GEMINI_OK)).toBe("ok");
    expect(
      geminiText({
        candidates: [
          { content: { parts: [{ text: "hidden", thought: true }, { text: "shown" }] } },
        ],
      }),
    ).toBe("shown");
  });
  it("treats an empty answer as a failure, not an empty success", async () => {
    const client = openAiCompatible({
      provider: "opencode",
      baseUrl: "https://x",
      model: "m",
      apiKey: "k",
      fetcher: reply(200, { choices: [{ message: { content: [{ type: "thinking" }] } }] }),
    });
    await expect(client.generate({ prompt: "p" })).rejects.toBeInstanceOf(LlmServiceError);
  });
});

describe("error classes", () => {
  it("429 and 402 are rate/quota", () => {
    expect(classify("opencode", 429, "slow down")).toBeInstanceOf(LlmRateLimitError);
    expect(classify("opencode", 402, "pay")).toBeInstanceOf(LlmRateLimitError);
  });
  it("a quota word under another status is still rate/quota", () => {
    expect(classify("gemini", 403, '{"status":"RESOURCE_EXHAUSTED"}')).toBeInstanceOf(
      LlmRateLimitError,
    );
    expect(classify("groq", 400, "Rate limit reached: TPM")).toBeInstanceOf(LlmRateLimitError);
  });
  it("a bad key or a 5xx is a service error", () => {
    expect(classify("opencode", 401, "Invalid credential")).toBeInstanceOf(LlmServiceError);
    expect(classify("groq", 503, "overloaded")).toBeInstanceOf(LlmServiceError);
  });
  it("a dropped connection is a service error", async () => {
    const client = gemini({
      model: "m",
      apiKey: "k",
      fetcher: async () => {
        throw new Error("ECONNRESET");
      },
    });
    await expect(client.generate({ prompt: "p" })).rejects.toThrow(/connection failed/);
  });
  it("the key goes in a header, never in the URL", async () => {
    let seen = "";
    const client = gemini({
      model: "m",
      apiKey: "SECRET",
      fetcher: async (url) => {
        seen = url;
        return new Response(JSON.stringify(GEMINI_OK));
      },
    });
    await client.generate({ prompt: "p" });
    expect(seen).not.toContain("SECRET");
  });
});

const failing = (error: Error): LlmClient => ({
  generate: () => Promise.reject(error),
});
const working = (text: string): LlmClient => ({
  generate: () => Promise.resolve({ text, provider: "p", model: "m" }),
});

describe("the chain", () => {
  it("returns the first tier that answers", async () => {
    const result = await chain([
      { name: "a", client: working("one") },
      { name: "b", client: working("two") },
    ]).generate({ prompt: "p" });
    expect(result.text).toBe("one");
  });
  it("moves past a rate limit and past a service error", async () => {
    const result = await chain([
      { name: "a", client: failing(new LlmRateLimitError("spent", "a", 429)) },
      { name: "b", client: failing(new LlmServiceError("down", "b", 503)) },
      { name: "c", client: working("third") },
    ]).generate({ prompt: "p" });
    expect(result.text).toBe("third");
  });
  it("stops with one error that names every tier", async () => {
    const run = chain([
      { name: "a", client: failing(new LlmRateLimitError("spent", "a", 429)) },
      { name: "b", client: failing(new LlmServiceError("down", "b", 503)) },
    ]).generate({ prompt: "p" });
    await expect(run).rejects.toBeInstanceOf(LlmExhaustedError);
    await expect(run).rejects.toThrow(/a: spent; b: down/);
  });
  it("with no tiers it says so", async () => {
    await expect(chain([]).generate({ prompt: "p" })).rejects.toThrow(/no provider/);
  });
});

describe("the chain from the environment", () => {
  it("orders Gemini, Groq big, Groq second, and OpenCode (Haiku) last", () => {
    const tiers = chainFromEnv({ OPENCODE_API_KEY: "a", GEMINI_API_KEY: "b", GROQ_API_KEY: "c" });
    expect(tiers.map((tier) => tier.name)).toEqual([
      "gemini/gemini-2.5-flash",
      "groq/openai/gpt-oss-120b",
      "groq/qwen/qwen3.8-27b",
      "opencode/claude-haiku-5-5",
    ]);
  });
  it("leaves out a tier with no key", () => {
    expect(chainFromEnv({ GROQ_API_KEY: "c" }).map((tier) => tier.name)).toEqual([
      "groq/openai/gpt-oss-120b",
      "groq/qwen/qwen3.8-27b",
    ]);
  });
  it("asks Gemini first and never reaches OpenCode when Gemini answers", async () => {
    const calls: string[] = [];
    const fetcher: Fetch = async (url) => {
      calls.push(url);
      if (url.includes("opencode")) return new Response("Invalid credential", { status: 401 });
      return new Response(JSON.stringify(GEMINI_OK));
    };
    const tiers = chainFromEnv({ OPENCODE_API_KEY: "a", GEMINI_API_KEY: "b" }, fetcher);
    const result = await chain(tiers).generate({ prompt: "p" });
    expect(result.provider).toBe("gemini");
    expect(calls).toHaveLength(1);
    expect(calls[0]).not.toContain("opencode");
  });
  it("reports token counts when the provider sends them", async () => {
    const client = openAiCompatible({
      provider: "opencode",
      baseUrl: "https://x",
      model: "m",
      apiKey: "k",
      fetcher: reply(200, { ...OPENCODE_HAIKU, usage: { prompt_tokens: 8, completion_tokens: 3 } }),
    });
    expect((await client.generate({ prompt: "p" })).usage).toEqual({ input: 8, output: 3 });
  });
  it("accepts the Haiku reply shape too", async () => {
    const tiers = chainFromEnv(
      { OPENCODE_API_KEY: "a", OPENCODE_MODEL: "claude-haiku-5-5" },
      reply(200, OPENCODE_HAIKU),
    );
    expect((await chain(tiers).generate({ prompt: "p" })).text).toBe("ok");
  });
});

describe("finish reason and timeout", () => {
  const openAi = (finish: string) =>
    openAiCompatible({
      provider: "opencode",
      baseUrl: "https://x",
      model: "m",
      apiKey: "k",
      fetcher: reply(200, { choices: [{ message: { content: "cut" }, finish_reason: finish }] }),
    });
  it("reports a reply cut at the token cap as length", async () => {
    expect((await openAi("length").generate({ prompt: "p" })).finishReason).toBe("length");
    expect((await openAi("stop").generate({ prompt: "p" })).finishReason).toBe("stop");
  });
  it("reads Gemini's MAX_TOKENS as length", async () => {
    const client = gemini({
      model: "m",
      apiKey: "k",
      fetcher: reply(200, {
        candidates: [{ content: { parts: [{ text: "cut" }] }, finishReason: "MAX_TOKENS" }],
      }),
    });
    expect((await client.generate({ prompt: "p" })).finishReason).toBe("length");
  });
  it("allows five minutes per request", async () => {
    const { REQUEST_TIMEOUT_MS } = await import("./providers");
    expect(REQUEST_TIMEOUT_MS).toBe(300_000);
  });
});

describe("the model a reply names", () => {
  it("records the model the OpenAI-style response reports, not the configured alias", async () => {
    const client = openAiCompatible({
      provider: "groq",
      baseUrl: "https://x",
      model: "alias-model",
      apiKey: "k",
      fetcher: reply(200, { ...OPENCODE_HAIKU, model: "real-model-0613" }),
    });
    expect((await client.generate({ prompt: "p" })).model).toBe("real-model-0613");
  });
  it("records Gemini's modelVersion", async () => {
    const client = gemini({
      model: "gemini-2.5-flash",
      apiKey: "k",
      fetcher: reply(200, { ...GEMINI_OK, modelVersion: "gemini-3.5-flash-lite" }),
    });
    expect((await client.generate({ prompt: "p" })).model).toBe("gemini-3.5-flash-lite");
  });
  it("falls back to the configured name when the response does not say", async () => {
    const client = gemini({
      model: "gemini-2.5-flash",
      apiKey: "k",
      fetcher: reply(200, GEMINI_OK),
    });
    expect((await client.generate({ prompt: "p" })).model).toBe("gemini-2.5-flash");
  });
});

describe("the token cap per mode", () => {
  it("a file written for the first time is a draft, a rewritten one is a repair", () => {
    expect(writeMode(false)).toBe("draft");
    expect(writeMode(true)).toBe("repair");
    expect(MODE_TOKENS).toEqual({ propose: 2000, draft: 3000, repair: 1500 });
  });
  it("sends the cap it was given, and the draft cap when none is given", async () => {
    const sent: number[] = [];
    const capture: Fetch = async (_url, init) => {
      sent.push(JSON.parse(String(init.body)).max_tokens);
      return new Response(JSON.stringify(OPENCODE_HAIKU), { status: 200 });
    };
    const client = openAiCompatible({
      provider: "x",
      baseUrl: "https://x",
      model: "m",
      apiKey: "k",
      fetcher: capture,
    });
    await client.generate({ prompt: "p", maxTokens: MODE_TOKENS.repair });
    await client.generate({ prompt: "p" });
    expect(sent).toEqual([1500, 3000]);
  });
});
