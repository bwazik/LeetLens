/**
 * The worked examples are the one thing the model never writes: a person
 * confirms them against the live problem page, and the pipeline writes the file.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

/**
 * An example value is text the person reads and checks. A model that writes a list or
 * a number there means its JSON text, so take that instead of refusing the reply.
 */
const asText = z.preprocess(
  (value) =>
    typeof value === "number" ||
    typeof value === "boolean" ||
    (typeof value === "object" && value !== null)
      ? JSON.stringify(value)
      : value,
  z.string(),
);

export const Examples = z
  .array(
    z
      .object({
        input: z.record(z.string(), asText),
        result: asText.pipe(z.string().min(1)),
      })
      .strict(),
  )
  .min(1)
  .max(6);

export type ExampleList = z.infer<typeof Examples>;

export function writeExamples(dir: string, examples: ExampleList): void {
  const body = examples
    .map(
      (example) =>
        "  { input: " +
        JSON.stringify(example.input) +
        ", result: " +
        JSON.stringify(example.result) +
        " },",
    )
    .join("\n");
  writeFileSync(
    path.join(dir, "examples.ts"),
    [
      'import type { DemoExample } from "../../lib/demo";',
      "",
      "/** Worked examples the solution has to reproduce, confirmed by a person against the problem page. */",
      "export const examples: DemoExample[] = [",
      body,
      "];",
      "",
    ].join("\n"),
  );
}
