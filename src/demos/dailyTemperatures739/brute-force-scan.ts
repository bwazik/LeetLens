/**
 * 739, approach one: for each day, look right until a strictly warmer day shows up.
 *
 * The scan is simple and costs up to one pass to the right for every day, so it is
 * quadratic in the worst case. Each beat finishes one day: the answer cell is filled
 * if a warmer day was found, and stays 0 if the scan ran off the end.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, StateEntry } from "../../lib/demo";
import { SCAN_VIEWS, SCAN_LAYOUT } from "./views";
import { parseNumbers, INPUT_TEMPERATURES } from "./input";
import { formatList as format } from "../../lib/format";

export const SOURCE = `function dailyTemperatures(temperatures) {
  const answer = new Array(temperatures.length).fill(0);
  let i = 0;
  let d = 0;
  for (i = 0; i < temperatures.length; i += 1) {
    d = 1;
    while (i + d < temperatures.length && temperatures[i + d] <= temperatures[i]) {
      d += 1;
    }
    if (i + d < temperatures.length) answer[i] = d;
    // @step look
  }
  // @step done
  return answer;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "dailyTemperatures";

export const WATCH: WatchEntry[] = [
  { name: "waits", expr: "answer" },
  { name: "tones", expr: "tonesOf(answer)" },
  { name: "dayAt", expr: "dayOf(i)" },
  { name: "todayTemp", expr: "temperatures[dayOf(i)]" },
];

export const NOTES: Record<string, string> = {
  look: "Day {dayAt} is {todayTemp}. The scan looked right until a warmer day, or ran off the end and the cell stays 0.",
  done: "Every day has been scanned, so the answer row is complete.",
};

/** The structures this walk keeps: the row it fills, and the day it is reading. */
export const STATE: StateEntry[] = [
  { name: "waits", kind: "row", view: "waits" },
  { name: "todayTemp", kind: "scalar", view: "today" },
];

/** The same algorithm in C#, mirroring the JavaScript line for line. */
const CSHARP = [
  "static int[] DailyTemperatures(int[] temperatures) { // @js:1",
  "    var answer = new int[temperatures.Length]; // @js:2",
  "    int i = 0; // @js:3",
  "    int d = 0; // @js:4",
  "    for (i = 0; i < temperatures.Length; i += 1) { // @js:5",
  "        d = 1; // @js:6",
  "        while (i + d < temperatures.Length && temperatures[i + d] <= temperatures[i]) { // @js:7",
  "            d += 1; // @js:8",
  "        } // @js:9",
  "        if (i + d < temperatures.Length) answer[i] = d; // @js:10",
  "    } // @js:11",
  "    return answer; // @js:12",
  "} // @js:13",
];

/** Context for the watch expressions: the row length fixes the cell count. */
function contextFor(length: number) {
  return {
    tonesOf: (cells: number[]) => cells.map((value) => (value === 0 ? "out" : "")),
    dayOf: (day: number) => Math.min(day, length - 1),
  };
}

export function buildPlan(temperaturesText: string = INPUT_TEMPERATURES): Plan {
  const temperatures = parseNumbers(temperaturesText);
  const context = contextFor(temperatures.length);

  const { trace } = runProgram({
    title: "739. Daily Temperatures",
    input: temperatures.join(", "),
    source: SOURCE,
    entry: ENTRY,
    args: [temperatures],
    watch: WATCH,
    notes: NOTES,
    context,
    format,
  });

  return toPlan(trace, {
    id: "daily-temperatures-739",
    views: SCAN_VIEWS,
    layout: SCAN_LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "brute-force-scan",
  label: "scan right for a warmer day",
  summary:
    "For each day, look right until a strictly warmer day appears and record the distance; if none appears, the answer stays 0. Up to one scan per day: O(n²) in the worst case.",
  build: (values) => buildPlan(values.temperatures ?? ""),
  setup: (values) => {
    const temperatures = parseNumbers(values.temperatures ?? "");
    return { args: [temperatures], context: contextFor(temperatures.length), format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
