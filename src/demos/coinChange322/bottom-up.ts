/**
 * 322, approach: fill a table of the fewest coins for every amount from 0 up to
 * the target. Each amount is built from the smaller amounts already in the table,
 * so one pass with one coin loop inside it is enough.
 *
 * The table is the canvas. The pointer marks the amount being filled, and the
 * answer is read from the last cell once the target is reached.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, StateEntry } from "../../lib/demo";
import { VIEWS, LAYOUT } from "./views";
import { parseNumbers, parseAmount, INPUT_COINS, INPUT_AMOUNT } from "./input";
import { formatText as format } from "../../lib/format";

export const SOURCE = `function coinChange(coins, amount) {
  const fewest = [0];
  let amountNow = 0;
  let coinUsed = 0;
  // @step start
  for (amountNow = 1; amountNow <= amount; amountNow += 1) {
    fewest[amountNow] = Infinity;
    coinUsed = 0;
    for (const coin of coins) {
      if (coin <= amountNow && fewest[amountNow - coin] + 1 < fewest[amountNow]) {
        fewest[amountNow] = fewest[amountNow - coin] + 1;
        coinUsed = coin;
      }
      // @step reach if coin === coins[coins.length - 1] && coinUsed > 0
      // @step stuck if coin === coins[coins.length - 1] && coinUsed === 0
    }
  }
  return fewest[amount] === Infinity ? -1 : fewest[amount];
}`;

/** Function declared in SOURCE. */
export const ENTRY = "coinChange";

/** Unreached amounts show as "inf" so the row reads as plain text. */
function showRow(row: number[]): string[] {
  return row.map((value) => (value === Infinity ? "inf" : String(value)));
}

/** The answer stays "?" until the target cell exists, then shows -1 or the count. */
function showAnswer(row: number[], target: number): string {
  if (row.length <= target) return "?";
  const value = row[target];
  return value === Infinity ? "-1" : String(value);
}

function contextFor() {
  return { showRow, showAnswer };
}

export const WATCH: WatchEntry[] = [
  { name: "fewest", expr: "showRow(fewest)" },
  { name: "amountNow", expr: "amountNow" },
  { name: "answer", expr: "showAnswer(fewest, amount)" },
  { name: "coinUsed", expr: "coinUsed" },
  { name: "rest", expr: "amountNow - coinUsed" },
  { name: "value", expr: "fewest[amountNow] === Infinity ? -1 : fewest[amountNow]" },
];

export const NOTES: Record<string, string> = {
  start:
    "The table starts with amount 0, which needs no coins. Each amount after it is filled from the smaller amounts already in the table.",
  reach:
    "Amount {amountNow}: the best way is one {coinUsed} coin on top of amount {rest}, so it takes {value|coin}.",
  stuck:
    "Amount {amountNow}: no coin fits without leaving an unreachable rest, so it stays out of reach (shown as inf).",
};

/**
 * The structures this walk keeps: the table of fewest coins and the answer read
 * from it. Both are on screen.
 */
export const STATE: StateEntry[] = [
  { name: "fewest", kind: "row", view: "table" },
  { name: "answer", kind: "scalar", view: "answer" },
];

export function buildPlan(
  coinsText: string = INPUT_COINS,
  amountText: string = INPUT_AMOUNT,
): Plan {
  const coins = parseNumbers(coinsText);
  const amount = parseAmount(amountText);

  const { trace } = runProgram({
    title: "322. Coin Change",
    input: coins.join(", ") + " / " + String(amount),
    source: SOURCE,
    entry: ENTRY,
    args: [coins, amount],
    watch: WATCH,
    notes: NOTES,
    context: contextFor(),
    format,
  });

  return toPlan(trace, {
    id: "coin-change-322",
    views: VIEWS,
    layout: LAYOUT,
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "bottom-up",
  label: "Fill a Table from the Bottom Up",
  summary:
    "Fills the fewest coins for every amount from 0 to the target, each from the smaller amounts already in the table: O(amount x coins) time, O(amount) space.",
  build: (values) => buildPlan(values.coins ?? "", values.amount ?? ""),
  setup: (values) => {
    const coins = parseNumbers(values.coins ?? "");
    const amount = parseAmount(values.amount ?? "");
    return { args: [coins, amount], context: contextFor(), format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
