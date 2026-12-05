/**
 * Which client a run uses (plan section 8, row M2). ROUTER=v2 swaps the plain
 * failover chain for the router with error classes, pacing and deadlines. The
 * flag defaults to v1, so a deployment that never sets it keeps today's flow.
 */
import { chain, chainFromEnv, type ChainEnv } from "./chain";
import { DEFAULT_LIMITS } from "./pacing";
import { router, type RouterOptions, type RouterTier } from "./router";
import type { Fetch, LlmClient } from "./types";

export interface SelectEnv extends ChainEnv {
  ROUTER?: string;
}

/** The longest one call may run on a provider (plan section 8.1). */
export const CAP_MS: Record<string, number> = {
  gemini: 45_000,
  groq: 30_000,
  opencode: 60_000,
};

/** A run stops sending calls 8 minutes in and never sends more than 6 (plan section 8). */
export const RUN_DEADLINE_MS = 8 * 60_000;
export const RUN_CALL_BUDGET = 6;

/**
 * The chain's tiers with the router's metadata: the tier number, the provider's
 * token limits where the plan knows them, and its per-call cap. The order is
 * the chain's order; the name keeps its "provider/model" shape.
 */
export function routerTiersFromEnv(env: ChainEnv, fetcher?: Fetch): RouterTier[] {
  return chainFromEnv(env, fetcher).map((tier, index) => {
    const slash = tier.name.indexOf("/");
    const provider = tier.name.slice(0, slash);
    const model = tier.name.slice(slash + 1);
    return {
      name: tier.name,
      provider,
      model,
      tier: index + 1,
      client: tier.client,
      limits: DEFAULT_LIMITS[provider],
      capMs: CAP_MS[provider] ?? 60_000,
    };
  });
}

export interface SelectOptions {
  fetcher?: Fetch;
  /** Overrides for the router's deadline, budget, clock and hooks; tests drive these. */
  routerOptions?: RouterOptions;
}

/** The v1 chain, or the v2 router when ROUTER=v2. Anything else, including unset, is v1. */
export function selectClient(env: SelectEnv, options: SelectOptions = {}): LlmClient {
  if (env.ROUTER === "v2") {
    return router(routerTiersFromEnv(env, options.fetcher), {
      deadlineAt: Date.now() + RUN_DEADLINE_MS,
      callBudget: RUN_CALL_BUDGET,
      ...options.routerOptions,
    });
  }
  return chain(chainFromEnv(env, options.fetcher));
}
