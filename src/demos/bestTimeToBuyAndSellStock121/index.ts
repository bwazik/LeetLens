/**
 * 121. Best Time to Buy and Sell Stock: one approach, so there is no chip row.
 *
 * One walk over the prices keeps the lowest price seen so far and the best gain
 * against it. The row of prices is the canvas; the two scalars beside it show the
 * running state.
 */
import type { DemoSpec } from "../../lib/demo";
import { provenance } from "./provenance";
import { examples } from "./examples";
import { INPUT_PRICES, MAX_LENGTH, MAX_PRICE, randomValues } from "./input";
import { checkReference } from "./reference";
import { approach as onePass } from "./one-pass";

export const demo: DemoSpec = {
  id: "best-time-to-buy-and-sell-stock-121",
  label: "121 · Best Time to Buy and Sell Stock",
  fields: [
    {
      name: "prices",
      label: "prices",
      hint: "up to " + String(MAX_LENGTH) + " prices, each from 0 to " + String(MAX_PRICE),
      value: INPUT_PRICES,
      placeholder: "7, 1, 5, 3, 6, 4",
    },
  ],
  approaches: [onePass],
  defaultApproach: onePass.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
