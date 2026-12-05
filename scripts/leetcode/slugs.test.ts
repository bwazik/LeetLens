import { describe, expect, it, vi } from "vitest";
import { NeedsFacts } from "./codec";
import { fetchIndex, loadIndex, slugFor } from "./slugs";

describe("slug index (committed)", () => {
  const index = loadIndex();
  it("resolves 64 to minimum-path-sum", () => {
    expect(slugFor(64, index).slug).toBe("minimum-path-sum");
  });
  it("resolves the fixture problems", () => {
    expect(slugFor(1, index).slug).toBe("two-sum");
    expect(slugFor(394, index).slug).toBe("decode-string");
  });
  it("covers the whole list with unique numbers", () => {
    expect(index.problems.length).toBe(index.total);
    expect(new Set(index.problems.map((p) => p.number)).size).toBe(index.problems.length);
  });
  it("stops with needs-facts on an unknown number", () => {
    expect(() => slugFor(99999, index)).toThrow(NeedsFacts);
  });
});

describe("fetchIndex", () => {
  const row = (n: number) => ({
    questionFrontendId: String(n),
    titleSlug: "p-" + n,
    title: "P" + n,
    paidOnly: n === 3,
  });
  it("paginates with skip and never touches the network", async () => {
    const calls: number[] = [];
    const fake = vi.fn(async (_url: unknown, init?: RequestInit) => {
      const { variables } = JSON.parse(String(init?.body));
      calls.push(variables.skip);
      const rows = [1, 2, 3, 4, 5].slice(variables.skip, variables.skip + variables.limit).map(row);
      return new Response(
        JSON.stringify({ data: { problemsetQuestionList: { total: 5, data: rows } } }),
      );
    });
    const index = await fetchIndex(
      fake as unknown as typeof fetch,
      () => new Date("2026-12-05T00:00:00Z"),
    );
    expect(calls).toEqual([0]);
    expect(index.problems.map((p) => p.number)).toEqual([1, 2, 3, 4, 5]);
    expect(index.problems[2].paidOnly).toBe(true);
    expect(index.fetchedAt).toBe("2026-12-05T00:00:00.000Z");
  });
  it("asks for the next page when total exceeds one page", async () => {
    const skips: number[] = [];
    const fake = async (_u: unknown, init?: RequestInit) => {
      const { variables } = JSON.parse(String(init?.body));
      skips.push(variables.skip);
      const n = variables.skip === 0 ? 100 : 20;
      const rows = Array.from({ length: n }, (_, i) => row(variables.skip + i + 1));
      return new Response(
        JSON.stringify({ data: { problemsetQuestionList: { total: 120, data: rows } } }),
      );
    };
    const index = await fetchIndex(fake as unknown as typeof fetch);
    expect(skips).toEqual([0, 100]);
    expect(index.problems).toHaveLength(120);
  });
  it("fails loudly on an error status", async () => {
    const fake = async () => new Response("no", { status: 403 });
    await expect(fetchIndex(fake as unknown as typeof fetch)).rejects.toThrow("403");
  });
});
