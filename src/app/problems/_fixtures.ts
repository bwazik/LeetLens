/**
 * Problem data for the first page.
 *
 * The database arrives in step 10 of the plan; until then the page reads from
 * here, so the route, the tabs and the player can be built and seen on the
 * domain without pretending a table exists.
 */

export interface ProblemContent {
  statement: string[];
  examples: { input: string; output: string; explanation?: string }[];
  constraints: string[];
}

export interface Problem {
  number: number;
  slug: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  tags: string[];
  content: ProblemContent;
  editorial: string;
  leetcodeUrl: string;
}

export const PROBLEMS: Problem[] = [
  {
    number: 1,
    slug: "two-sum",
    title: "Two Sum",
    difficulty: "easy",
    tags: ["Array", "Hash Table"],
    content: {
      statement: [
        "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
        "You may assume that each input would have exactly one solution, and you may not use the same element twice.",
        "You can return the answer in any order.",
      ],
      examples: [
        {
          input: "nums = [2,7,11,15], target = 9",
          output: "[0,1]",
          explanation: "Because nums[0] + nums[1] == 9, we return [0, 1].",
        },
        { input: "nums = [3,2,4], target = 6", output: "[1,2]" },
        { input: "nums = [3,3], target = 6", output: "[0,1]" },
      ],
      constraints: [
        "2 <= nums.length <= 10^4",
        "-10^9 <= nums[i] <= 10^9",
        "-10^9 <= target <= 10^9",
        "Only one valid answer exists.",
      ],
    },
    editorial:
      "The brute force answer checks every pair, which is O(n^2) time and O(1) space. The one that matters walks the array once and remembers what it has already seen: for each value, the partner it needs is target - value, so a map from value to index turns the search into a lookup. One pass, O(n) time, O(n) space.",
    leetcodeUrl: "https://leetcode.com/problems/two-sum/",
  },
];

export function getProblem(slug: string): Problem | undefined {
  return PROBLEMS.find((problem) => problem.slug === slug);
}

export const TABS = [
  { segment: "description", label: "Description" },
  { segment: "visualization", label: "Visualization" },
  { segment: "editorial", label: "Editorial" },
  { segment: "solutions", label: "Solutions" },
] as const;
