/** Typed input for 851: the richer pairs, and how quiet each person is. */
export const INPUT_RICHER = "1,0 2,1 3,1";
export const INPUT_QUIET = "3,2,5,4";

/** The most people one picture holds; the page's first example has eight. */
export const MAX_PEOPLE = 8;

export function parseQuiet(raw: string): number[] {
  const parts = raw
    .replace(/[[\]]/g, " ")
    .split(/[,\s]+/)
    .filter(Boolean);
  if (parts.length === 0) throw new Error("Type the quiet values, like 3,2,5,4.");
  if (parts.length > MAX_PEOPLE) {
    throw new Error(
      "That is " + String(parts.length) + " people; the picture holds " + String(MAX_PEOPLE) + ".",
    );
  }
  return parts.map((part) => {
    const value = Number(part);
    if (!Number.isFinite(value) || !Number.isInteger(value)) {
      throw new Error('"' + part + '" is not a whole number.');
    }
    return value;
  });
}

/** Pairs as "richer,poorer", rows by space: 1,0 means 1 has more than 0. */
export function parseRicher(raw: string, n: number): Array<[number, number]> {
  const rows = raw.replace(/[[\]]/g, " ").split(/\s+/).filter(Boolean);
  const pairs: Array<[number, number]> = [];
  for (const row of rows) {
    const cells = row
      .split(",")
      .map((cell) => cell.trim())
      .filter(Boolean);
    if (cells.length !== 2) throw new Error('"' + row + '" is not a pair like 1,0.');
    const a = Number(cells[0]);
    const b = Number(cells[1]);
    if (!Number.isInteger(a) || !Number.isInteger(b)) {
      throw new Error('"' + row + '" is not two whole numbers.');
    }
    if (a < 0 || b < 0 || a >= n || b >= n) {
      throw new Error('"' + row + '" names somebody who is not in the quiet list.');
    }
    pairs.push([a, b]);
  }
  return pairs;
}

/** A small graph: a few people, and enough edges to make a chain. */
export function randomValues(random: () => number): Record<string, string> {
  const n = 3 + Math.floor(random() * 3);
  const quiet: string[] = [];
  for (let i = 0; i < n; i += 1) quiet.push(String(1 + Math.floor(random() * 9)));
  const pairs: string[] = [];
  for (let i = 1; i < n; i += 1) {
    pairs.push(String(i) + "," + String(Math.floor(random() * i)));
    if (random() < 0.4 && i > 1) {
      pairs.push(String(i) + "," + String(Math.floor(random() * (i - 1))));
    }
  }
  return { richer: pairs.join(" "), quiet: quiet.join(",") };
}
