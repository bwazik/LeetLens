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
  const n = temperatures.length;
  const answer = new Array(n).fill(0);
  let i = 0;
  let d = 1;
  for (i = 0; i < n; i += 1) {
    d = 1;
    // @step start if i + d < n
    while (i + d < n && temperatures[i + d] <= temperatures[i]) {
      d += 1;
      // @step scan
    }
    if (i + d < n) {
      answer[i] = d;
      // @step found
    } else {
      // @step none
    }
  }
  // @step done
  return answer;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "dailyTemperatures";

/**
 * Captured at every beat. lookAt is the day the scan is reading right now (-1 when it
 * has run off the end), and a day has a settled answer only after its own found or
 * none beat, so the answer row never shows a value the scan has not reached.
 */
export const WATCH: WatchEntry[] = [
  // The code's own names, so the debug table reads beside the source.
  { name: "answer", expr: "answer.slice()" },
  { name: "i", expr: "i" },
  { name: "d", expr: "d" },
  { name: "waits", expr: "answer" },
  { name: "tones", expr: "tonesOf(answer)" },
  { name: "temps", expr: "temperatures" },
  { name: "dayAt", expr: "i < n ? i : -1" },
  { name: "lookAt", expr: "i < n && i + d < n ? i + d : -1" },
  { name: "todayTemp", expr: "i < n ? temperatures[i] : 'none'" },
  { name: "lookTemp", expr: "i < n && i + d < n ? temperatures[i + d] : 'none'" },
  { name: "gap", expr: "d" },
  { name: "checked", expr: "i + d - 1" },
  { name: "noneAt", expr: "beat === 'none' ? i : -1" },
];

export const NOTES: Record<string, string> = {
  start: "Day {dayAt} is {todayTemp}. Look at day {lookAt}, the next one to the right: {lookTemp}.",
  scan: "Day {checked} is not warmer than {todayTemp}, so keep going right.",
  found: "Day {lookAt} is {lookTemp}, warmer than {todayTemp}, so day {dayAt} waits {gap|day}.",
  none: "The scan ran off the end with no warmer day, so day {dayAt} stays 0.",
  done: "Every day has been scanned, so the answer row is complete.",
};

/** The structures this walk keeps: the row it fills, and the day it is reading. */
export const STATE: StateEntry[] = [
  { name: "waits", kind: "row", view: "waits" },
  { name: "todayTemp", kind: "scalar", view: "today" },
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
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "brute-force-scan",
  label: "Scan Right for a Warmer Day",
  summary:
    "For each day, look right until a strictly warmer day appears and record the distance; if none appears, the answer stays 0. Up to one scan per day: O(n²) in the worst case.",
  build: (values) => buildPlan(values.temperatures ?? ""),
  setup: (values) => {
    const temperatures = parseNumbers(values.temperatures ?? "");
    return { args: [temperatures], context: contextFor(temperatures.length), format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  // One beat per look to the right, which is the point of this approach.
  beats: 30,
  state: STATE,
};
