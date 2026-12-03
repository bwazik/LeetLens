/**
 * 394. Decode String. Two approaches, so the chip row shows.
 *
 * The problem file owns the field and the two ways of solving it; each approach
 * owns its own source, notes, C# listing and views.
 */
import type { DemoSpec } from "../../lib/demo";
import { provenance } from "./provenance";
import { examples } from "./examples";
import { INPUT, randomValues } from "./input";
import { checkReference } from "./reference";
import { approach as stack } from "./stack";
import { approach as countBuild } from "./count-build";

export const demo: DemoSpec = {
  id: "decode-string-394",
  label: "394 · Decode String",
  fields: [
    {
      name: "s",
      label: "input",
      hint: "string",
      value: INPUT,
      placeholder: "2[abc]3[cd]ef",
      wide: true,
    },
  ],
  approaches: [stack, countBuild],
  provenance,
  examples,
  defaultApproach: stack.id,
  randomValues,
  checkReference,
};
