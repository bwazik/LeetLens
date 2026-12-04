/**
 * 136, approach one: XOR every number into one running value.
 *
 * Equal pairs cancel to zero, so whatever is left at the end is the number that
 * appears once. One pass, one fold per number, constant extra space. The row of
 * numbers is the canvas and the running value is the answer.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, StateEntry } from "../../lib/demo";
import { VIEWS, LAYOUT } from "./views";
import { parseNumbers, INPUT_NUMS } from "./input";
import { formatText as format } from "../../lib/format";

export const SOURCE = `function singleNumber(nums) {
  let answer = 0;
  let pos = -1;
  // @step open
  for (let i = 0; i < nums.length; i += 1) {
    pos = i;
    answer = answer ^ nums[i];
    // @step fold
  }
  pos = -1;
  // @step done
  return answer;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "singleNumber";

export const WATCH: WatchEntry[] = [
  { name: "nums", expr: "nums" },
  { name: "pos", expr: "pos" },
  { name: "answer", expr: "answer" },
];

export const NOTES: Record<string, string> = {
  open: "The running value starts at {answer}, and no number has been folded in yet.",
  fold: "Position {pos} is folded in with XOR. The running value is now {answer}; equal pairs cancel to 0.",
  done: "Every number has been folded in, so the value left is the one that appears once: {answer}.",
};

/**
 * The structures this walk keeps: the row of numbers and the running value.
 * Both are on screen.
 */
export const STATE: StateEntry[] = [
  { name: "nums", kind: "row", view: "nums" },
  { name: "answer", kind: "scalar", view: "answer" },
];

/** Drops a surrounding pair of square brackets so "[2,2,1]" and "2, 2, 1" read the same. */
function withoutBrackets(raw: string): string {
  const text = raw.trim();
  if (text.startsWith("[") && text.endsWith("]")) {
    return text.slice(1, -1).trim();
  }
  return text;
}

export function buildPlan(numsText: string = INPUT_NUMS): Plan {
  const nums = parseNumbers(withoutBrackets(numsText));

  const { trace } = runProgram({
    title: "136. Single Number",
    input: nums.join(", "),
    source: SOURCE,
    entry: ENTRY,
    args: [nums],
    watch: WATCH,
    notes: NOTES,
    context: {},
    format,
  });

  return toPlan(trace, {
    id: "single-number-136",
    views: VIEWS,
    layout: LAYOUT,
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "xor",
  label: "XOR Every Number",
  summary:
    "XOR folds every number into one running value. Equal pairs cancel to zero, so the value left is the number that appears once: O(n) time, O(1) space.",
  build: (values) => buildPlan(values.nums ?? ""),
  setup: (values) => {
    const nums = parseNumbers(withoutBrackets(values.nums ?? ""));
    return { args: [nums], context: {}, format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
