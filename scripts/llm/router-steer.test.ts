import { describe, expect, it } from "vitest";
import { router, type RouterTier } from "./router";
import type { LlmClient, LlmResult } from "./types";

const reply = (text: string): LlmResult => ({
  text,
  provider: "p",
  model: "resolved-alias",
  usage: { input: 10, output: 5 },
  finishReason: "stop",
});
const client = (text: string, seen: string[]): LlmClient => ({
  async generate() {
    seen.push(text);
    return reply(text);
  },
});
const tier = (name: string, c: LlmClient, n: number): RouterTier => ({
  name,
  provider: name.split("/")[0],
  model: name,
  tier: n,
  client: c,
  capMs: 45_000,
});

describe("the router can be steered away from a tier", () => {
  it("names the tier that answered, as configured, not the model's own alias", async () => {
    const seen: string[] = [];
    const r = router([tier("a/one", client("A", seen), 1)]);
    const result = await r.generate({ prompt: "x" });
    expect(result.tier).toBe("a/one");
    expect(result.model).toBe("resolved-alias");
  });

  it("tries an avoided tier last: the next tier answers while the first is healthy", async () => {
    const seen: string[] = [];
    const r = router([tier("a/one", client("A", seen), 1), tier("b/two", client("B", seen), 2)]);
    const result = await r.generate({ prompt: "x", avoidTiers: ["a/one"] });
    expect(result.tier).toBe("b/two");
    expect(seen).toEqual(["B"]);
  });

  it("still uses an avoided tier when it is the only one that can answer", async () => {
    const seen: string[] = [];
    const r = router([tier("a/one", client("A", seen), 1)]);
    const result = await r.generate({ prompt: "x", avoidTiers: ["a/one"] });
    expect(result.tier).toBe("a/one");
  });

  it("keeps the configured order when nothing is avoided", async () => {
    const seen: string[] = [];
    const r = router([tier("a/one", client("A", seen), 1), tier("b/two", client("B", seen), 2)]);
    expect((await r.generate({ prompt: "x" })).tier).toBe("a/one");
  });
});
