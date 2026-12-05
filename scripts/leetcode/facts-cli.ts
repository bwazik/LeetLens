/**
 * `npm run facts -- <number>`: fetch one new problem's facts and write them next
 * to where its demo will live.
 *
 * Number to slug comes from the committed index, so it works offline up to the
 * GraphQL call. Writes `facts.json` (the parsed signature, examples and
 * constraints; the statement stays a link) and, as before, `content.json` in the
 * old format so nothing downstream changes. It only ever creates a new problem's
 * folder: a folder that already holds a built demo is refused, and the legacy
 * folders are never touched.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fetchLeetCodeText, writeContentJson } from "../generate/leetcode";
import { NeedsFacts } from "./codec";
import { factsFromQuestion, type ProblemFacts, type Question } from "./facts";
import { factsFromPaste, type Paste } from "./manual";
import { loadIndex, slugFor, type SlugIndex } from "./slugs";

const ENDPOINT = "https://leetcode.com/graphql";
const BROWSER_UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";
const QUERY =
  "query problem($titleSlug: String!) { question(titleSlug: $titleSlug) { questionFrontendId title titleSlug difficulty metaData exampleTestcases content } }";

export async function fetchQuestion(
  slug: string,
  fetchImpl: typeof fetch = fetch,
): Promise<Question> {
  const response = await fetchImpl(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Referer: "https://leetcode.com/problems/" + slug + "/",
      "User-Agent": BROWSER_UA,
    },
    body: JSON.stringify({ query: QUERY, variables: { titleSlug: slug } }),
  });
  if (!response.ok) throw new Error("LeetCode answered HTTP " + String(response.status));
  const body = (await response.json()) as { data?: { question?: Question | null } };
  const question = body.data?.question;
  if (!question) throw new NeedsFacts("not-found", "LeetCode has no problem " + slug);
  return question;
}

/** src/demos/<camelTitle><number>, the same name the generator gives a new problem. */
export function folderFor(number: number, slug: string): string {
  const words = slug.split("-");
  const camel = words
    .map((w, i) => (i === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join("");
  return camel + String(number);
}

export interface FactsRun {
  number: number;
  root: string;
  index?: SlugIndex;
  fetchImpl?: typeof fetch;
  now?: () => Date;
  /** A pasted question (see manual.ts); skips the network and writes facts.json only. */
  paste?: Paste;
}

export interface FactsResult {
  dir: string;
  factsFile: string;
  contentFile: string | null;
  facts: ProblemFacts;
}

export async function runFacts(run: FactsRun): Promise<FactsResult> {
  const row = slugFor(run.number, run.index ?? loadIndex());
  const dir = path.join(run.root, "src", "demos", folderFor(run.number, row.slug));
  if (existsSync(dir) && readdirSync(dir).some((f) => f !== "facts.json" && f !== "content.json"))
    throw new Error(dir + " already holds a built problem; facts are for new problems only");

  const fetchedAt = (run.now ?? (() => new Date()))().toISOString();
  const facts = run.paste
    ? factsFromPaste({ ...run.paste, number: run.number }, run.index ?? loadIndex(), fetchedAt)
    : factsFromQuestion(await fetchQuestion(row.slug, run.fetchImpl), fetchedAt);

  mkdirSync(dir, { recursive: true });
  const factsFile = path.join(dir, "facts.json");
  writeFileSync(factsFile, JSON.stringify(facts, null, 2) + "\n");
  const text = run.paste ? null : await fetchLeetCodeText(row.slug, { fetchImpl: run.fetchImpl });
  const contentFile = text ? writeContentJson(dir, text) : null;
  return { dir, factsFile, contentFile, facts };
}

if (process.argv[1]?.endsWith("facts-cli.ts")) {
  const number = Number(process.argv[2]);
  if (!Number.isInteger(number) || number < 1) {
    console.error("usage: npm run facts -- <problem number> [--paste file.json]");
    process.exit(2);
  }
  const at = process.argv.indexOf("--paste");
  const paste: Paste | undefined =
    at > 0 ? (JSON.parse(readFileSync(process.argv[at + 1] ?? "", "utf8")) as Paste) : undefined;
  runFacts({ number, root: process.cwd(), paste }).then(
    (r) => {
      console.log("wrote " + r.factsFile);
      console.log(r.contentFile ? "wrote " + r.contentFile : "content.json: LeetCode gave no text");
    },
    (error: unknown) => {
      if (error instanceof NeedsFacts) {
        console.error("needs-facts (" + error.reason + "): " + error.message);
        process.exit(3);
      }
      console.error(String((error as Error).message));
      process.exit(1);
    },
  );
}
