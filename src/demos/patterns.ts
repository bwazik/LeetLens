/**
 * The nineteen patterns, and the problems that teach them.
 *
 * This is the one place the teaching order lives. The README's problem list is
 * generated from it together with the registry, so a problem added to one and not
 * the other fails a test instead of going stale on the front page.
 */
export interface Pattern {
  /** Stable name, used in the README and in tests. */
  name: string;
  /** Demo ids that teach this pattern, in the order they are worth reading. */
  problems: string[];
}

export const PATTERNS: Pattern[] = [
  {
    name: "Two Pointers",
    problems: [
      "valid-palindrome-125",
      "two-sum-167",
      "container-with-most-water-two-pointers-11",
      "container-with-most-water-11",
    ],
  },
  {
    name: "Sliding Window",
    problems: ["longest-substring-3", "minimum-window-substring-76", "sliding-window-maximum-239"],
  },
  { name: "Binary Search", problems: ["search-rotated-33", "search-in-a-bst-700"] },
  { name: "Sorting", problems: ["sort-array-912", "merge-intervals-56"] },
  { name: "Recursion", problems: ["fibonacci-509"] },
  { name: "Backtracking", problems: ["permutations-46"] },
  { name: "Divide and Conquer", problems: ["max-subarray-53"] },
  {
    name: "Dynamic Programming",
    problems: ["unique-paths-62", "climbing-stairs-70", "coin-change-322", "edit-distance-72"],
  },
  { name: "Greedy", problems: ["jump-game-55", "best-time-to-buy-and-sell-stock-121"] },
  { name: "Breadth First Search", problems: ["rotting-oranges-994", "level-order-102"] },
  { name: "Depth First Search", problems: ["path-sum-112", "number-of-islands-200"] },
  { name: "Topological Sort", problems: ["loud-and-rich-851", "course-schedule-207"] },
  { name: "Bit Manipulation", problems: ["number-of-1-bits-191", "single-number-136"] },
  { name: "Math", problems: ["palindrome-number-9"] },
  // A pattern may stand here before its first problem does: the generate screen
  // registers into a pattern that is already named, so the name comes first.
  { name: "Stack", problems: [] },
  { name: "Hashing", problems: [] },
  { name: "Strings", problems: [] },
  {
    name: "Monotonic Stack",
    problems: ["daily-temperatures-739", "largest-rectangle-in-histogram-84"],
  },
  {
    name: "Design",
    problems: [
      "min-stack-155",
      "number-of-recent-calls-933",
      "evaluate-reverse-polish-notation-150",
    ],
  },
  { name: "Simulation", problems: ["spiral-matrix-54", "rotate-image-48"] },
];

/** The problems that came before the sixteen, in the order they were built. */
export const BEFORE_THE_PATTERNS: string[] = [
  "two-sum-1",
  "contains-duplicate-217",
  "reverse-linked-list-206",
  "decode-string-394",
  "kth-largest-element-215",
  "implement-trie-208",
  "redundant-connection-684",
];
