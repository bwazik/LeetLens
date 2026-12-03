/** Typed input for 206: the values of the list, in order, with the checks it needs. */

import { wholeNumber } from "../../lib/input";
export const INPUT_NUMBERS = [1, 2, 3];

/** Caps that keep a typed list drawable. */
export const MAX_NUMBERS = 7;
export const MAX_VALUE = 10000;

/** "1, 2, 3" or "[1, 2, 3]" -> values, in the order given. */
export function parseNumbers(raw: string): number[] {
  const text = raw.trim().replace(/^\[/, "").replace(/\]$/, "");
  const parts = text.split(/[,\s]+/).filter(Boolean);
  // The problem allows an empty list, typed as [].
  if (parts.length === 0 && /^\s*\[\s*\]\s*$/.test(raw)) return [];
  if (parts.length === 0) throw new Error("Type the values, like 1, 2, 3, or [] for an empty list.");
  if (parts.length > MAX_NUMBERS) {
    throw new Error(
      "That is " + String(parts.length) + " values; the limit is " + String(MAX_NUMBERS) + ".",
    );
  }
  const numbers = parts.map((part) => wholeNumber(part, "values", MAX_VALUE));
  return numbers;
}

export interface ListNode {
  value: number;
  next: ListNode | null;
}

/** A real singly linked list, built back to front so each node points at the next. */
export function buildList(values: number[]): { head: ListNode | null; nodes: ListNode[] } {
  const nodes: ListNode[] = [];
  let head: ListNode | null = null;
  for (let i = values.length - 1; i >= 0; i -= 1) {
    const node: ListNode = { value: values[i], next: head };
    nodes.unshift(node);
    head = node;
  }
  return { head, nodes };
}

/** A valid random input: two to six distinct values inside the value cap. */
export function randomValues(random: () => number): Record<string, string> {
  const count = 2 + Math.floor(random() * 5);
  const pool = new Set<number>();
  while (pool.size < count) pool.add(Math.floor(random() * 90));
  return { numbers: [...pool].join(", ") };
}
