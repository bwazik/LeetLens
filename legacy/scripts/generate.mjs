#!/usr/bin/env node
/**
 * The generator, first slice. Three commands:
 *   npm run generate -- propose  --number 191 --title "Number of 1 Bits" [--statement-file f]
 *   npm run generate -- scaffold --number 191 --title "Number of 1 Bits" --approaches a,b
 *   npm run generate -- scope    --number 191 --title "Number of 1 Bits"
 *   npm run generate -- run      --number N --title T --proposal p.json --pick a,b --examples e.json
 *                                [--pattern "Bit Manipulation"] (--replay r.json | --live-go-ahead)
 *
 * `run` writes the folder, runs the gates in a child process, retries at most twice and
 * enters the registry only on a pass and only when --pattern is given. It spends credit
 * only with --live-go-ahead, which is for after the owner has said go. With --replay it
 * answers from a recording and spends nothing. With neither it prints what it would do.
 * Keys come from OPENCODE_API_KEY, GEMINI_API_KEY and GROQ_API_KEY in the environment.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { createServer } from "vite";

const [command, ...rest] = process.argv.slice(2);
const flag = (name) => {
  const at = rest.indexOf("--" + name);
  return at >= 0 ? rest[at + 1] : undefined;
};
const number = Number(flag("number"));
const title = flag("title");
if (!["propose", "scaffold", "scope", "run"].includes(command) || !number || !title) {
  console.error('usage: npm run generate -- <propose|scaffold|scope> --number N --title "Title"');
  process.exit(2);
}

const server = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "silent",
});
try {
  const load = (file) => server.ssrLoadModule("/scripts/" + file);
  const { namesFor, scaffoldProblem } = await load("generate/scaffold.ts");
  if (command === "propose") {
    const { chain, chainFromEnv } = await load("llm/chain.ts");
    const { propose } = await load("generate/propose.ts");
    const tiers = chainFromEnv(process.env);
    if (tiers.length === 0) {
      console.error("no key set: OPENCODE_API_KEY, GEMINI_API_KEY or GROQ_API_KEY");
      process.exit(2);
    }
    const file = flag("statement-file");
    const statement = file ? readFileSync(file, "utf8") : undefined;
    const outcome = await propose(chain(tiers), { number, title, statement });
    console.log(JSON.stringify(outcome, null, 2));
  } else if (command === "scaffold") {
    const approaches = (flag("approaches") ?? "").split(",").filter(Boolean);
    const made = scaffoldProblem(process.cwd(), {
      number,
      title,
      approaches,
      verified: new Date().toISOString().slice(0, 10),
    });
    console.log("created " + made.dir + " for " + made.id);
  } else if (command === "run") {
    const { chain, chainFromEnv } = await load("llm/chain.ts");
    const { replayClient } = await load("llm/replay.ts");
    const { runPipeline } = await load("generate/pipeline.ts");
    const { isolatedGates } = await load("generate/isolated.ts");
    const { exampleFolder, MODEL_FOLDER } = await load("generate/write.ts");
    const { changedPaths } = await load("generate/scope.ts");
    const { Proposal } = await load("generate/proposal.ts");
    const { Examples } = await load("generate/examples.ts");

    const proposal = Proposal.parse(JSON.parse(readFileSync(flag("proposal"), "utf8")));
    if (proposal.status !== "proposal")
      throw new Error("that proposal is a needs-view stop; there is nothing to build");
    const pick = (flag("pick") ?? "").split(",").filter(Boolean);
    const approaches = pick.map((id) => {
      const found = proposal.approaches.find((approach) => approach.id === id);
      if (!found) throw new Error("the proposal has no approach " + id);
      return found;
    });
    if (approaches.length === 0) throw new Error("--pick names no approach");
    const examples = Examples.parse(JSON.parse(readFileSync(flag("examples"), "utf8")));
    const root = process.cwd();

    const replay = flag("replay");
    if (!replay && !rest.includes("--live-go-ahead")) {
      const tiers = chainFromEnv(process.env);
      console.log(
        "dry run, nothing sent. Would write " +
          namesFor(number, title).id +
          " with " +
          approaches.map((a) => a.id).join(", ") +
          " through " +
          (tiers.map((t) => t.name).join(" > ") || "no configured tier") +
          ". Add --live-go-ahead only after the owner has said go, or --replay <file> to use a recording.",
      );
      process.exit(3);
    }
    const client = replay
      ? replayClient(JSON.parse(readFileSync(replay, "utf8")))
      : chain(chainFromEnv(process.env));
    const result = await runPipeline({
      root,
      client,
      runGates: isolatedGates(root),
      problem: { number, title },
      approaches,
      examples,
      fields: proposal.fields,
      modelFolder: exampleFolder(root),
      pattern: flag("pattern"),
      captureDir: path.join(root, ".generate-debug"),
      today: new Date().toISOString().slice(0, 10),
      changed: () => changedPaths(root),
    });
    void MODEL_FOLDER;
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.status === "passed" ? 0 : 1);
  } else {
    const { checkScope, changedPaths } = await load("generate/scope.ts");
    const names = namesFor(number, title);
    const result = checkScope(changedPaths(process.cwd()), names.folder, names.id);
    console.log(
      result.ok
        ? "in scope"
        : "REJECTED, outside " + names.folder + ": " + result.outside.join(", "),
    );
    process.exit(result.ok ? 0 : 1);
  }
} catch (error) {
  console.error(String(error.message ?? error));
  process.exit(1);
} finally {
  await server.close();
}
