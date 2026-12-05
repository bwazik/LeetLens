import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PROBLEMS } from ".";
import { specProblems } from "../problems/index.generated";
import { demo as demo102 } from "./tree102";
import { demo as demo167 } from "./twoSum167";
import { demo as demo394 } from "./decodeString394";
import { demo as demo1 } from "./twoSum1";
import { demo as demo217 } from "./containsDuplicate217";
import { demo as demo206 } from "./reverseList206";
import { demo as demo933 } from "./recentCalls933";
import { demo as demo215 } from "./kthLargest215";
import { demo as demo700 } from "./searchBst700";
import { demo as demo207 } from "./courseSchedule207";
import { demo as demo200 } from "./numIslands200";
import { demo as demo208 } from "./trie208";
import { demo as demo48 } from "./rotateImage48";
import { demo as demo684 } from "./unionFind684";
import { demo as demo125 } from "./palindrome125";
import { demo as demo33 } from "./searchRotated33";
import { demo as demo912 } from "./sortArray912";
import { demo as demo509 } from "./fibonacci509";
import { demo as demo46 } from "./permutations46";
import { demo as demo53 } from "./maxSubarray53";
import { demo as demo3 } from "./longestSubstring3";
import { demo as demo62 } from "./uniquePaths62";
import { demo as demo55 } from "./jumpGame55";
import { demo as demo994 } from "./rottingOranges994";
import { demo as demo112 } from "./pathSum112";
import { demo as demo851 } from "./loudAndRich851";
import { demo as demo191 } from "./numberOf1Bits191";
import { demo as demo9 } from "./palindromeNumber9";
import { demo as demo155 } from "./minStack155";
import { demo as demo54 } from "./spiralMatrix54";
import { demo as evaluateReversePolishNotation150 } from "./evaluateReversePolishNotation150";
import { demo as dailyTemperatures739 } from "./dailyTemperatures739";
import { demo as largestRectangleInHistogram84 } from "./largestRectangleInHistogram84";
import { demo as climbingStairs70 } from "./climbingStairs70";
import { demo as bestTimeToBuyAndSellStock121 } from "./bestTimeToBuyAndSellStock121";
import { demo as singleNumber136 } from "./singleNumber136";
import { demo as coinChange322 } from "./coinChange322";
import { demo as editDistance72 } from "./editDistance72";
import { demo as minimumWindowSubstring76 } from "./minimumWindowSubstring76";
import { demo as slidingWindowMaximum239 } from "./slidingWindowMaximum239";
import { demo as mergeIntervals56 } from "./mergeIntervals56";
import { demo as containerWithMostWaterTwoPointers11 } from "./containerWithMostWaterTwoPointers11";

/** The folder each problem lives in. A folder with no entry here is an orphan. */
const BY_FOLDER: Record<string, (typeof PROBLEMS)[number]> = {
  tree102: demo102,
  twoSum167: demo167,
  decodeString394: demo394,
  twoSum1: demo1,
  containsDuplicate217: demo217,
  reverseList206: demo206,
  recentCalls933: demo933,
  kthLargest215: demo215,
  searchBst700: demo700,
  courseSchedule207: demo207,
  numIslands200: demo200,
  trie208: demo208,
  rotateImage48: demo48,
  unionFind684: demo684,
  palindrome125: demo125,
  searchRotated33: demo33,
  sortArray912: demo912,
  fibonacci509: demo509,
  permutations46: demo46,
  maxSubarray53: demo53,
  longestSubstring3: demo3,
  uniquePaths62: demo62,
  jumpGame55: demo55,
  rottingOranges994: demo994,
  pathSum112: demo112,
  loudAndRich851: demo851,
  numberOf1Bits191: demo191,
  palindromeNumber9: demo9,
  minStack155: demo155,
  spiralMatrix54: demo54,
  evaluateReversePolishNotation150: evaluateReversePolishNotation150,
  dailyTemperatures739: dailyTemperatures739,
  largestRectangleInHistogram84: largestRectangleInHistogram84,
  climbingStairs70: climbingStairs70,
  bestTimeToBuyAndSellStock121: bestTimeToBuyAndSellStock121,
  singleNumber136: singleNumber136,
  coinChange322: coinChange322,
  editDistance72: editDistance72,
  minimumWindowSubstring76: minimumWindowSubstring76,
  slidingWindowMaximum239: slidingWindowMaximum239,
  mergeIntervals56: mergeIntervals56,
  containerWithMostWaterTwoPointers11: containerWithMostWaterTwoPointers11,
};

/**
 * The structural rules, checked rather than described.
 *
 * 1. A problem folder is self-contained: it imports its own files and `lib`, and
 *    never another problem folder or the registry. Otherwise the folders drift
 *    back into one tangle.
 * 2. The player and the views never name a problem. They draw whatever
 *    plan they are given, so a problem name in there is a leak.
 * 3. Every folder under src/demos that has an index.ts is in the registry, and
 *    nothing else is.
 */
const DEMOS = join(process.cwd(), "src", "demos");
const GENERIC = ["src/player", "src/components"];

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx)$/.test(entry)) out.push(full);
  }
  return out;
}

function importSpecifiers(file: string): string[] {
  const text = readFileSync(file, "utf8");
  const found: string[] = [];
  const re = /(?:from\s+|import\s*\()\s*["']([^"']+)["']/g;
  let match = re.exec(text);
  while (match) {
    found.push(match[1]);
    match = re.exec(text);
  }
  return found;
}

describe("problem folders", () => {
  const folders = readdirSync(DEMOS)
    .filter((entry) => statSync(join(DEMOS, entry)).isDirectory())
    .filter((entry) => entry !== "__golden__");

  it("finds the problem folders", () => {
    // Folders are the legacy problems; the rest are written as data under src/problems.
    expect(folders.length + specProblems.length).toBe(PROBLEMS.length);
  });

  for (const folder of folders) {
    it(`${folder}: imports only its own files and lib`, () => {
      const files = walk(join(DEMOS, folder)).filter((file) => !/\.test\.tsx?$/.test(file));
      for (const file of files) {
        for (const specifier of importSpecifiers(file)) {
          if (!specifier.startsWith(".")) continue;
          const ok =
            specifier === "." || specifier.startsWith("./") || specifier.startsWith("../../lib/");
          expect(ok, `${file} imports ${specifier}`).toBe(true);
        }
      }
    });
  }

  it("lists every folder in the registry, once each", () => {
    const ids = PROBLEMS.map((problem) => problem.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const folder of folders) {
      const demo = BY_FOLDER[folder];
      expect(demo, `${folder} has no problem in the registry`).toBeDefined();
      expect(PROBLEMS, `${folder} is not in PROBLEMS`).toContain(demo);
    }
  });
});

describe("the generic layer", () => {
  const NAMES = /\b(167|394|102|twoSum|decodeString|levelOrder)\b/;

  for (const dir of GENERIC) {
    it(`${dir}: names no problem`, () => {
      const offenders = walk(join(process.cwd(), dir))
        .filter((file) => !/\.test\.tsx?$/.test(file))
        .filter((file) => NAMES.test(readFileSync(file, "utf8")));
      expect(offenders).toEqual([]);
    });
  }
});
