/**
 * 322. Coin Change - one approach: fill a table of the fewest coins for every
 * amount from 0 up to the target, so each smaller answer is ready before it is
 * needed.
 */
import type { DemoSpec } from "../../lib/demo";
import { provenance } from "./provenance";
import { examples } from "./examples";
import { INPUT_COINS, INPUT_AMOUNT, MAX_COIN, MAX_AMOUNT, randomValues } from "./input";
import { checkReference } from "./reference";
import { approach as bottomUp } from "./bottom-up";

export const demo: DemoSpec = {
  id: "coin-change-322",
  label: "322 · Coin Change",
  fields: [
    {
      name: "coins",
      label: "coins",
      hint: "int[], whole numbers 1 to " + String(MAX_COIN),
      value: INPUT_COINS,
      placeholder: "1, 2, 5",
    },
    {
      name: "amount",
      label: "amount",
      hint: "int, 0 to " + String(MAX_AMOUNT),
      value: INPUT_AMOUNT,
      placeholder: "11",
    },
  ],
  approaches: [bottomUp],
  defaultApproach: bottomUp.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
