/**
 * "322 Coin Change" or "#11. Container With Most Water, two pointers": the number and the
 * title, in that order. Anything after the first comma that is not inside brackets is
 * the person's request (an approach, a hint), not part of the title, so it must not
 * reach the slug or the LeetCode lookup. "Pow(x, n)" keeps its comma.
 */
export function parseProblem(text: string): { number: number; title: string } | null {
  const match = /^\s*#?(\d{1,4})\s*[.):-]?\s+(.{2,})$/.exec(text);
  if (!match) return null;
  const number = Number(match[1]);
  if (!number) return null;
  let title = match[2].trim();
  let depth = 0;
  for (let at = 0; at < title.length; at += 1) {
    const char = title[at];
    if (char === "(") depth += 1;
    else if (char === ")") depth = Math.max(0, depth - 1);
    else if (char === "," && depth === 0) {
      title = title.slice(0, at).trim();
      break;
    }
  }
  if (title.length < 2) return null;
  return { number, title };
}
