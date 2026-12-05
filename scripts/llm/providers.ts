/**
 * One adapter per provider. Each turns an LlmRequest into that provider's HTTP
 * call, turns the reply into plain text, and sorts failures into two classes:
 * rate/quota (move on) and service (also move on, but reported differently).
 */
import { MODE_TOKENS } from "./modes";
import {
  LlmRateLimitError,
  LlmServiceError,
  type Fetch,
  type LlmClient,
  type LlmRequest,
  type LlmResult,
} from "./types";

/** How long one provider request may run, reply body included. The write step is the slow one. */
export const REQUEST_TIMEOUT_MS = 300_000;
const QUOTA_WORDS =
  /rate limit|free usage limit|insufficient balance|quota|resource_exhausted|tpm|rpd/i;

/** A limit the provider names as daily, or spent credit: waiting a minute will not help. */
const DAY_WORDS =
  /per[ -]?day|requests per day|tokens per day|\brpd\b|\btpd\b|daily|insufficient balance|free usage limit|credit/i;

/** Retry-After as milliseconds: whole seconds, or an HTTP date. Undefined when absent or unreadable. */
export function retryAfterMs(
  header: string | null | undefined,
  now = Date.now(),
): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.round(seconds * 1000);
  const at = Date.parse(header);
  return Number.isNaN(at) ? undefined : Math.max(0, at - now);
}

/** Sort an HTTP failure into the right error class. Exported for tests. */
export function classify(
  provider: string,
  status: number,
  body: string,
  retryAfter?: string | null,
): Error {
  const said = body.slice(0, 300).replace(/\s+/g, " ");
  if (status === 429 || status === 402 || QUOTA_WORDS.test(body)) {
    return new LlmRateLimitError(
      provider + " rate or quota limit (HTTP " + String(status) + "): " + said,
      provider,
      status,
      status === 402 || DAY_WORDS.test(body) ? "day" : "minute",
      retryAfterMs(retryAfter),
    );
  }
  return new LlmServiceError(provider + " HTTP " + String(status) + ": " + said, provider, status);
}

/**
 * OpenAI-style message content is a string, or a list of parts where reasoning
 * sits beside the text. Keep only the text parts. Exported for tests.
 */
export function openAiText(content: unknown): string {
  if (typeof content === "string") return content.trim();
  if (!Array.isArray(content)) return "";
  return content
    .map((part) => {
      if (typeof part === "string") return part;
      const record = part as { type?: string; text?: unknown };
      return record.type === "text" && typeof record.text === "string" ? record.text : "";
    })
    .join("")
    .trim();
}

/** Gemini: candidates[0].content.parts, skipping parts marked as thoughts. Exported for tests. */
export function geminiText(body: unknown): string {
  const parts =
    (body as { candidates?: Array<{ content?: { parts?: Array<Record<string, unknown>> } }> })
      .candidates?.[0]?.content?.parts ?? [];
  return parts
    .filter((part) => part.thought !== true && typeof part.text === "string")
    .map((part) => part.text as string)
    .join("")
    .trim();
}

async function post(
  provider: string,
  fetcher: Fetch,
  url: string,
  headers: Record<string, string>,
  payload: unknown,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetcher(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new LlmServiceError(
      provider + " connection failed: " + String((error as Error).message),
      provider,
      500,
    );
  }
  let raw: string;
  try {
    raw = await response.text();
  } catch (error) {
    throw new LlmServiceError(
      provider + " stopped sending its reply: " + String((error as Error).message),
      provider,
      500,
    );
  }
  if (!response.ok)
    throw classify(provider, response.status, raw, response.headers.get("retry-after"));
  try {
    return JSON.parse(raw);
  } catch {
    throw new LlmServiceError(provider + " sent a reply that is not JSON", provider, 502);
  }
}

/**
 * The model the provider says answered. A configured name can be an alias that
 * routes elsewhere, so a recorded reply names what the response itself reports,
 * and falls back to the configured name when the response does not say.
 */
export function resolvedModel(reported: unknown, configured: string): string {
  return typeof reported === "string" && reported.trim() ? reported.trim() : configured;
}

function nonEmpty(
  provider: string,
  model: string,
  text: string,
  usage?: LlmResult["usage"],
  finishReason?: LlmResult["finishReason"],
  detail?: string,
): LlmResult {
  if (text.length === 0) {
    throw new LlmServiceError(
      provider +
        " [" +
        model +
        "] returned no text (finish: " +
        String(finishReason ?? "unknown") +
        ", tokens: " +
        (usage ? String(usage.input) + " in, " + String(usage.output) + " out" : "unknown") +
        (detail ? ", " + detail : "") +
        ")",
      provider,
      502,
    );
  }
  return {
    text,
    provider,
    model,
    ...(usage ? { usage } : {}),
    ...(finishReason ? { finishReason } : {}),
  };
}

export interface OpenAiCompatibleConfig {
  provider: string;
  baseUrl: string;
  model: string;
  apiKey: string;
  /** Sent as `reasoning_effort`: a reasoning model can otherwise spend the whole reply thinking. */
  reasoningEffort?: "low" | "medium" | "high";
  fetcher?: Fetch;
}

/** Names only (never values) of what an empty choice did carry, for a diagnosable error. */
function shapeOf(choice: unknown): string {
  const message = (choice as { message?: Record<string, unknown> } | undefined)?.message;
  if (!message) return "no message in the choice";
  const content = message.content;
  const kind = Array.isArray(content) ? "a parts list" : typeof content;
  return "message fields: " + Object.keys(message).join("/") + "; content was " + kind;
}

function openAiFinish(reason: unknown): LlmResult["finishReason"] {
  if (reason === "length") return "length";
  if (reason === "stop") return "stop";
  return reason === undefined || reason === null ? undefined : "other";
}

function geminiFinish(body: unknown): LlmResult["finishReason"] {
  const reason = (body as { candidates?: Array<{ finishReason?: unknown }> }).candidates?.[0]
    ?.finishReason;
  if (reason === "MAX_TOKENS") return "length";
  if (reason === "STOP") return "stop";
  return reason === undefined ? undefined : "other";
}

/** OpenCode and Groq both speak this. */
export function openAiCompatible(config: OpenAiCompatibleConfig): LlmClient {
  const fetcher = config.fetcher ?? fetch;
  return {
    async generate(request: LlmRequest): Promise<LlmResult> {
      const messages = [
        ...(request.system ? [{ role: "system", content: request.system }] : []),
        { role: "user", content: request.prompt },
      ];
      const body = (await post(
        config.provider,
        fetcher,
        config.baseUrl + "/chat/completions",
        { Authorization: "Bearer " + config.apiKey },
        {
          model: config.model,
          messages,
          max_tokens: request.maxTokens ?? MODE_TOKENS.draft,
          ...(config.reasoningEffort ? { reasoning_effort: config.reasoningEffort } : {}),
          ...(request.json ? { response_format: { type: "json_object" } } : {}),
        },
        request.timeoutMs,
      )) as {
        model?: unknown;
        choices?: Array<{ message?: { content?: unknown }; finish_reason?: unknown }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      const used = body.usage;
      return nonEmpty(
        config.provider,
        resolvedModel(body.model, config.model),
        openAiText(body.choices?.[0]?.message?.content),
        typeof used?.prompt_tokens === "number" && typeof used.completion_tokens === "number"
          ? { input: used.prompt_tokens, output: used.completion_tokens }
          : undefined,
        openAiFinish(body.choices?.[0]?.finish_reason),
        shapeOf(body.choices?.[0]),
      );
    },
  };
}

export interface GeminiConfig {
  model: string;
  apiKey: string;
  baseUrl?: string;
  fetcher?: Fetch;
}

export function gemini(config: GeminiConfig): LlmClient {
  const fetcher = config.fetcher ?? fetch;
  const base = config.baseUrl ?? "https://generativelanguage.googleapis.com/v1beta";
  return {
    async generate(request: LlmRequest): Promise<LlmResult> {
      const body = await post(
        "gemini",
        fetcher,
        base + "/models/" + config.model + ":generateContent",
        { "x-goog-api-key": config.apiKey },
        {
          contents: [{ role: "user", parts: [{ text: request.prompt }] }],
          ...(request.system ? { systemInstruction: { parts: [{ text: request.system }] } } : {}),
          generationConfig: {
            maxOutputTokens: request.maxTokens ?? MODE_TOKENS.draft,
            ...(request.json ? { responseMimeType: "application/json" } : {}),
          },
        },
        request.timeoutMs,
      );
      const meta = (
        body as { usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number } }
      ).usageMetadata;
      return nonEmpty(
        "gemini",
        resolvedModel((body as { modelVersion?: unknown }).modelVersion, config.model),
        geminiText(body),
        typeof meta?.promptTokenCount === "number"
          ? { input: meta.promptTokenCount, output: meta.candidatesTokenCount ?? 0 }
          : undefined,
        geminiFinish(body),
      );
    },
  };
}
