#!/usr/bin/env tsx
/**
 * `npm run gates -- <problem>` - every gate, for one problem folder.
 *
 * Runs the gates straight from the registry in `src/demos`, so what is checked is
 * exactly what the app imports. Prints one line per gate and exits non-zero if any
 * of them failed; `--json` prints the same results as data.
 */
import { PROBLEMS } from "../src/demos/index";
import { runGates } from "./gates-core";

const argv = process.argv.slice(2);
const json = argv.includes("--json");
const name = argv.find((arg) => !arg.startsWith("--"));

if (!name) {
  console.error("usage: npm run gates -- <problem> [--json]   e.g. npm run gates -- 394");
  process.exit(2);
}

const key = name.toLowerCase();
// An exact id wins outright; otherwise the name may be the first segment of
// an id, part of an id, part of the label, or the problem number.
const exact = PROBLEMS.filter((spec) => spec.id.toLowerCase() === key);
const matches =
  exact.length === 1
    ? exact
    : PROBLEMS.filter((spec) => {
        const id = spec.id.toLowerCase();
        const label = spec.label.toLowerCase();
        return (
          id.split("-")[0] === key ||
          id.includes(key) ||
          label.includes(key) ||
          label.split("·")[0].trim() === key
        );
      });

if (matches.length !== 1) {
  const known = PROBLEMS.map((spec) => "  " + spec.id + "   (" + spec.label + ")").join("\n");
  console.error(
    matches.length === 0
      ? "no problem matches " + JSON.stringify(name) + ". Known problems:\n" + known
      : "that matches " + String(matches.length) + " problems. Be more specific:\n" + known,
  );
  process.exit(2);
}

const spec = matches[0];
const gates = runGates(spec, { requireState: argv.includes("--strict") });
const failed = gates.filter((gate) => !gate.ok);

if (json) {
  console.log(
    JSON.stringify(
      { problem: spec.id, label: spec.label, gates, ok: failed.length === 0 },
      null,
      2,
    ),
  );
} else {
  console.log(spec.label + "  (" + spec.id + ")");
  const width = Math.max(...gates.map((gate) => gate.gate.length));
  for (const gate of gates) {
    const mark = gate.skipped ? "skip" : gate.ok ? "pass" : "FAIL";
    console.log("  " + gate.gate.padEnd(width) + "  " + mark + "  " + gate.message);
  }
  console.log("");
  const skipped = gates.filter((gate) => gate.skipped).length;
  console.log(
    String(gates.length) +
      " gates, " +
      String(gates.length - failed.length - skipped) +
      " passed, " +
      String(failed.length) +
      " failed" +
      (skipped > 0 ? ", " + String(skipped) + " skipped" : ""),
  );
}

process.exit(failed.length === 0 ? 0 : 1);
