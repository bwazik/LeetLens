/**
 * The failover chain: try each tier in order, move on when one is spent or
 * broken, and stop with one error that lists every tier's failure.
 */
import {
  LlmExhaustedError,
  type Fetch,
  type LlmClient,
  type LlmRequest,
  type LlmResult,
} from "./types";
import { gemini, openAiCompatible } from "./providers";

export interface Tier {
  /** Shown in failure lists, e.g. "groq/openai/gpt-oss-120b". */
  name: string;
  client: LlmClient;
}

export function chain(tiers: Tier[]): LlmClient {
  return {
    async generate(request: LlmRequest): Promise<LlmResult> {
      if (tiers.length === 0) throw new LlmExhaustedError(["no provider is configured"]);
      const failures: string[] = [];
      for (const tier of tiers) {
        try {
          return await tier.client.generate(request);
        } catch (error) {
          failures.push(tier.name + ": " + String((error as Error).message));
        }
      }
      throw new LlmExhaustedError(failures);
    },
  };
}

export interface ChainEnv {
  OPENCODE_API_KEY?: string;
  GEMINI_API_KEY?: string;
  GROQ_API_KEY?: string;
  OPENCODE_MODEL?: string;
  GEMINI_MODEL?: string;
  GROQ_PRIMARY_MODEL?: string;
  GROQ_SECONDARY_MODEL?: string;
}

export interface ChainOptions {
  /**
   * A merge writes one approach into a folder that already works, so a miss costs a
   * whole run: it asks the strongest free provider first (Gemini) and keeps OpenCode
   * and Groq behind it as failover. Everything stays on a free tier; a new problem and
   * the proposal keep the cheap first tier.
   */
  merge?: boolean;
}

/**
 * OpenCode, then Gemini, then Groq's big model, then Groq's second model. A
 * tier with no key is left out, not failed. Models are config; these are the
 * ones checked live on 2026-12-02.
 *
 * With `merge`, Gemini is put in front of that chain and OpenCode and Groq stay
 * behind it, because a merge has one narrow job and every miss costs the run.
 */
export function chainFromEnv(env: ChainEnv, fetcher?: Fetch, options: ChainOptions = {}): Tier[] {
  const tiers: Tier[] = [];
  // A merge asks the strongest free provider first: Gemini, ahead of the cheap tier.
  if (options.merge && env.GEMINI_API_KEY) {
    const model = env.GEMINI_MODEL ?? "gemini-2.5-flash";
    tiers.push({
      name: "gemini/" + model,
      client: gemini({ model, apiKey: env.GEMINI_API_KEY, fetcher }),
    });
  }
  if (env.OPENCODE_API_KEY) {
    const model = env.OPENCODE_MODEL ?? "claude-haiku-5-5";
    tiers.push({
      name: "opencode/" + model,
      client: openAiCompatible({
        provider: "opencode",
        baseUrl: "https://opencode.ai/inference/openai/v1",
        model,
        apiKey: env.OPENCODE_API_KEY,
        reasoningEffort: "low",
        fetcher,
      }),
    });
  }
  if (env.GEMINI_API_KEY && !tiers.some((tier) => tier.name.startsWith("gemini/"))) {
    const model = env.GEMINI_MODEL ?? "gemini-2.5-flash";
    tiers.push({
      name: "gemini/" + model,
      client: gemini({ model, apiKey: env.GEMINI_API_KEY, fetcher }),
    });
  }
  if (env.GROQ_API_KEY) {
    for (const model of [
      env.GROQ_PRIMARY_MODEL ?? "openai/gpt-oss-120b",
      env.GROQ_SECONDARY_MODEL ?? "qwen/qwen3.8-27b",
    ]) {
      tiers.push({
        name: "groq/" + model,
        client: openAiCompatible({
          provider: "groq",
          baseUrl: "https://api.groq.com/openai/v1",
          model,
          apiKey: env.GROQ_API_KEY,
          fetcher,
        }),
      });
    }
  }
  return tiers;
}
