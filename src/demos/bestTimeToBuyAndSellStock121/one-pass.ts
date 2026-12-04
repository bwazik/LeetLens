/**
 * 121, approach one: walk the prices once, remembering the lowest price seen
 * before today and the best profit so far.
 *
 * Each day is compared with the lowest price before it, so the walk is one pass:
 * O(n) time and O(1) space. The row of prices is the canvas; the lowest price and
 * the best profit are the two scalars beside it.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, StateEntry } from "../../lib/demo";
import { VIEWS, LAYOUT } from "./views";
import { parseNumbers, INPUT_PRICES } from "./input";
import { formatText as format } from "../../lib/format";

export const SOURCE = `function maxProfit(prices) {
  let lowest = prices[0];
  let buyDay = 1;
  let sellDay = 1;
  let best = 0;
  let day = 2;
  let cell = 1;
  // @step open
  while (day <= prices.length) {
    const price = prices[day - 1];
    if (price < lowest) {
      lowest = price;
      buyDay = day;
      // @step newLow
    }
    const gain = price - lowest;
    if (gain > best) {
      best = gain;
      sellDay = day;
      // @step profit
    }
    if (day >= prices.length) break;
    day = day + 1;
    cell = day - 1;
    // @step advance
  }
  cell = sellDay - 1;
  // @step done
  return best;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "maxProfit";

export const WATCH: WatchEntry[] = [
  { name: "prices", expr: "texts(prices)" },
  { name: "day", expr: "day" },
  { name: "cell", expr: "cell" },
  { name: "lowest", expr: "lowest" },
  { name: "best", expr: "best" },
  { name: "buyDay", expr: "buyDay" },
  { name: "sellDay", expr: "sellDay" },
];

export const NOTES: Record<string, string> = {
  open: "Day 1 sets the lowest price so far: {lowest}. The best profit so far is {best}.",
  newLow: "Day {day} is a new low, so buying there is the best chance: lowest is now {lowest}.",
  profit: "Day {day} beats the best so far: selling there gives {best}.",
  advance: "Move on to day {day}.",
  done: "No days left. Buy on day {buyDay} at {lowest} and sell on day {sellDay} for the best profit, {best}.",
};

/**
 * The structures this walk keeps: the row of prices, the lowest price and the
 * best profit. Every one of them is on screen.
 */
export const STATE: StateEntry[] = [
  { name: "prices", kind: "row", view: "prices" },
  { name: "lowest", kind: "scalar", view: "lowest" },
  { name: "best", kind: "scalar", view: "best" },
];

/** Renders the prices as text for the row view. */
export function contextFor() {
  return {
    texts: (list: number[]) => list.map((price) => String(price)),
  };
}

export function buildPlan(pricesText: string = INPUT_PRICES): Plan {
  const prices = parseNumbers(pricesText);

  const { trace } = runProgram({
    title: "121. Best Time to Buy and Sell Stock",
    input: prices.join(", "),
    source: SOURCE,
    entry: ENTRY,
    args: [prices],
    watch: WATCH,
    notes: NOTES,
    context: contextFor(),
    format,
  });

  return toPlan(trace, {
    id: "best-time-to-buy-and-sell-stock-121",
    views: VIEWS,
    layout: LAYOUT,
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "one-pass",
  label: "One Pass",
  summary:
    "Keep the lowest price so far and the best gain against it. One walk over the prices: O(n) time, O(1) space.",
  build: (values) => buildPlan(values.prices ?? ""),
  setup: (values) => {
    const prices = parseNumbers(values.prices ?? "");
    return { args: [prices], context: contextFor(), format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
