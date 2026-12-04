// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { TrieView, type TrieNodeSpec } from "./TrieView";

const root = (over: Partial<TrieNodeSpec> = {}): TrieNodeSpec => ({
  id: "0",
  ch: "",
  parent: -1,
  ends: false,
  status: "",
  ...over,
});

const node = (id: string, ch: string, parent: number): TrieNodeSpec => ({
  id,
  ch,
  parent,
  ends: false,
  status: "",
});

describe("TrieView", () => {
  it("draws siblings side by side under a shared parent", () => {
    // root -> a -> {c, b}, as in the words "ac, ab".
    const nodes = [root(), node("1", "a", 0), node("2", "c", 1), node("3", "b", 1)];
    const { container } = render(<TrieView viewId="v" label="TRIE" nodes={nodes} />);
    const left = (index: number) =>
      parseFloat(
        (container.querySelector(`[data-testid="trie-node-${String(index)}"]`) as HTMLElement)
          .style.left,
      );
    const top = (index: number) =>
      parseFloat(
        (container.querySelector(`[data-testid="trie-node-${String(index)}"]`) as HTMLElement)
          .style.top,
      );
    // c takes column 0, b column 1, both on the same row.
    expect(left(2)).toBe(0);
    expect(left(3)).toBe(66);
    expect(top(3)).toBe(top(2));
    // a and the root sit over the middle of the branch.
    expect(left(1)).toBe(33);
    expect(left(0)).toBe(33);
    // The canvas fits the drawn columns, so nothing spills into a scrollbar.
    const trie = container.querySelector(".trie") as HTMLElement;
    expect(parseFloat(trie.style.width)).toBe(132);
  });

  it("keeps a chain of single children in one column, so the word reads down", () => {
    const nodes = [root(), node("1", "a", 0), node("2", "b", 1)];
    const { container } = render(<TrieView viewId="v" label="TRIE" nodes={nodes} />);
    const left = (index: number) =>
      parseFloat(
        (container.querySelector(`[data-testid="trie-node-${String(index)}"]`) as HTMLElement)
          .style.left,
      );
    expect(left(0)).toBe(0);
    expect(left(1)).toBe(0);
    expect(left(2)).toBe(0);
  });

  it("shows an empty label instead of collapsing", () => {
    const { container } = render(<TrieView viewId="v" label="TRIE" nodes={[]} />);
    expect(container.querySelector(".trie-empty")?.textContent).toBe("empty trie");
  });
});
