/**
 * The owner's paste, for when LeetCode cannot be reached or hands back nothing
 * usable. He pastes the three parts LeetCode itself uses (the page's statement
 * HTML, the metaData JSON and the exampleTestcases text) into a JSON file, and
 * the same parser reads them. Any missing part stops with needs-facts; nothing is
 * guessed. The result is marked `source: "manual"`.
 */
import { NeedsFacts } from "./codec";
import { factsFromQuestion, type ProblemFacts } from "./facts";
import { slugFor, type SlugIndex } from "./slugs";

export interface Paste {
  number?: number;
  title?: string;
  difficulty?: string;
  metaData?: string;
  exampleTestcases?: string;
  content?: string;
}

const PARTS: (keyof Paste)[] = [
  "number",
  "title",
  "difficulty",
  "metaData",
  "exampleTestcases",
  "content",
];

export function factsFromPaste(paste: Paste, index: SlugIndex, fetchedAt: string): ProblemFacts {
  const missing = PARTS.filter((key) => {
    const value = paste[key];
    return value === undefined || value === null || (typeof value === "string" && !value.trim());
  });
  if (missing.length > 0)
    throw new NeedsFacts("paste-incomplete", "the paste is missing: " + missing.join(", "));
  const row = slugFor(paste.number as number, index);
  const facts = factsFromQuestion(
    {
      questionFrontendId: String(paste.number),
      title: paste.title as string,
      titleSlug: row.slug,
      difficulty: paste.difficulty as string,
      metaData: paste.metaData as string,
      exampleTestcases: paste.exampleTestcases as string,
      content: paste.content as string,
    },
    fetchedAt,
  );
  return { ...facts, source: "manual" };
}
