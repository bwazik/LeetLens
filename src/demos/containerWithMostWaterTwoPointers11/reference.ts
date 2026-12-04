import { parseHeights } from "./input";

export function maxAreaBruteForce(height: number[]): number {
  let max = 0;
  for (let i = 0; i < height.length; i++) {
    for (let j = i + 1; j < height.length; j++) {
      const currentArea = Math.min(height[i], height[j]) * (j - i);
      if (currentArea > max) {
        max = currentArea;
      }
    }
  }
  return max;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const height = parseHeights(values.height ?? "");
  const expected = String(maxAreaBruteForce(height));
  if (result.trim() !== expected) {
    return "said " + result.trim() + ", but the brute force says " + expected;
  }
  return null;
}
