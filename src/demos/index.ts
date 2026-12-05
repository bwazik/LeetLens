/**
 * index.ts - the problems on the page, in the order they are offered.
 *
 * This is the only file that lists them. Each problem owns a folder; a folder
 * never imports another folder, so the order here is the only place they meet.
 */
import { demo as containsDuplicate217 } from "./containsDuplicate217";
import { demo as courseSchedule207 } from "./courseSchedule207";
import { specProblems } from "../problems/index.generated";
import { demo as decodeString394 } from "./decodeString394";
import { demo as kthLargest215 } from "./kthLargest215";
import { demo as numIslands200 } from "./numIslands200";
import { demo as recentCalls933 } from "./recentCalls933";
import { demo as searchBst700 } from "./searchBst700";
import { demo as reverseList206 } from "./reverseList206";
import { demo as twoSum1 } from "./twoSum1";
import { demo as twoSum167 } from "./twoSum167";
import { demo as tree102 } from "./tree102";
import { demo as trie208 } from "./trie208";
import { demo as rotateImage48 } from "./rotateImage48";
import { demo as unionFind684 } from "./unionFind684";
import { demo as palindrome125 } from "./palindrome125";
import { demo as searchRotated33 } from "./searchRotated33";
import { demo as sortArray912 } from "./sortArray912";
import { demo as fibonacci509 } from "./fibonacci509";
import { demo as permutations46 } from "./permutations46";
import { demo as maxSubarray53 } from "./maxSubarray53";
import { demo as longestSubstring3 } from "./longestSubstring3";
import { demo as uniquePaths62 } from "./uniquePaths62";
import { demo as jumpGame55 } from "./jumpGame55";
import { demo as rottingOranges994 } from "./rottingOranges994";
import { demo as pathSum112 } from "./pathSum112";
import { demo as loudAndRich851 } from "./loudAndRich851";
import { demo as numberOf1Bits191 } from "./numberOf1Bits191";
import { demo as palindromeNumber9 } from "./palindromeNumber9";
import { demo as minStack155 } from "./minStack155";
import { demo as spiralMatrix54 } from "./spiralMatrix54";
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
import type { DemoSpec } from "../lib/demo";

/** The hand-written folders, frozen. */
export const LEGACY_PROBLEMS: DemoSpec[] = [
  decodeString394,
  twoSum167,
  tree102,
  twoSum1,
  containsDuplicate217,
  reverseList206,
  recentCalls933,
  kthLargest215,
  searchBst700,
  courseSchedule207,
  numIslands200,
  trie208,
  rotateImage48,
  unionFind684,
  palindrome125,
  searchRotated33,
  sortArray912,
  fibonacci509,
  permutations46,
  maxSubarray53,
  longestSubstring3,
  uniquePaths62,
  jumpGame55,
  rottingOranges994,
  pathSum112,
  loudAndRich851,
  numberOf1Bits191,
  palindromeNumber9,
  minStack155,
  spiralMatrix54,
  evaluateReversePolishNotation150,
  dailyTemperatures739,
  largestRectangleInHistogram84,
  climbingStairs70,
  bestTimeToBuyAndSellStock121,
  singleNumber136,
  coinChange322,
  editDistance72,
  minimumWindowSubstring76,
  slidingWindowMaximum239,
  mergeIntervals56,
  containerWithMostWaterTwoPointers11,
];

/** Every problem the site can show: the legacy folders, then the problems written as data. */
export const PROBLEMS: DemoSpec[] = [...LEGACY_PROBLEMS, ...specProblems];
