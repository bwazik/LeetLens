/** Typed input for 112: the tree in level order, and the sum wanted. */
export const INPUT_TREE = "5,4,8,11,#,13,4,7,2,#,#,#,1";
export const INPUT_TARGET = "22";

/** The most cells one picture can hold: the page's own first example is 13. */
export const MAX_NODES = 15;

/** A level-order row: numbers, and # for a missing child. */
export function parseTree(raw: string): Array<number | null> {
  if (/^\s*\[\s*\]\s*$/.test(raw)) return [];
  const parts = raw
    .replace(/[[\]]/g, " ")
    .split(/[,\s]+/)
    .filter(Boolean);
  if (parts.length === 0) throw new Error("Type the tree in level order, like 5,4,8,11,#,#,#,7,2, or [] for an empty tree.");
  const values = parts.map((part) => {
    if (part === "#" || part.toLowerCase() === "null") return null;
    const value = Number(part);
    if (!Number.isFinite(value) || !Number.isInteger(value)) {
      throw new Error('"' + part + '" is not a whole number, or # for a missing child.');
    }
    return value;
  });
  if (values[0] === null) throw new Error("The first cell is the root, so it cannot be #.");
  for (let i = 1; i < values.length; i += 1) {
    if (values[i] === null) continue;
    const parent = Math.floor((i - 1) / 2);
    if (values[parent] === null) {
      throw new Error(
        "Cell " + String(i) + " hangs off a missing parent; every child needs its parent.",
      );
    }
  }
  return values;
}

export function parseTarget(raw: string): number {
  const value = Number(raw.trim());
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    throw new Error("The target sum has to be a whole number.");
  }
  return value;
}

export function showTree(values: Array<number | null>): string {
  return values.length === 0 ? "[]" : values.map((value) => (value === null ? "#" : String(value))).join(",");
}

/** A small tree with a few leaves, so the descent and the unwind both show. */
export function randomValues(random: () => number): Record<string, string> {
  const size = 3 + Math.floor(random() * 3);
  const values: string[] = [];
  for (let i = 0; i < size; i += 1) {
    values.push(random() < 0.25 && i > 0 ? "#" : String(1 + Math.floor(random() * 6)));
  }
  values[0] = String(1 + Math.floor(random() * 6));
  // A child of a missing parent would be rejected by the parser; fill those in.
  for (let i = 1; i < values.length; i += 1) {
    const parent = Math.floor((i - 1) / 2);
    if (values[parent] === "#") values[i] = "#";
  }
  const target = String(2 + Math.floor(random() * 12));
  return { tree: values.join(","), target };
}
