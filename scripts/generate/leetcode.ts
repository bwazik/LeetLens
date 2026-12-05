/**
 * The problem's own words, fetched from LeetCode.
 *
 * A generated problem used to reach the site with an empty statement, no
 * constraints and no difficulty, because the generator only ever had the
 * registry's examples and a link. The rest of the catalogue already carries
 * LeetCode's text (see supabase/migrations/20261203000005_leetcode_text.sql), so
 * a new problem looks half-finished beside it.
 *
 * This module asks LeetCode's public GraphQL API for the statement, its
 * constraints and the difficulty, and turns the HTML into plain paragraphs. It is
 * best effort by design: a fetch that fails, times out or finds nothing returns
 * null and the run keeps going with the fields it had. Nothing here can fail a
 * run whose gates passed.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

const ENDPOINT = "https://leetcode.com/graphql";
const QUERY =
  "query problem($titleSlug: String!) { question(titleSlug: $titleSlug) { questionFrontendId title difficulty content } }";

const Reply = z.object({
  data: z
    .object({
      question: z
        .object({
          questionFrontendId: z.string(),
          title: z.string(),
          difficulty: z.string(),
          content: z.string().nullable(),
        })
        .nullable(),
    })
    .optional(),
});

export interface LeetCodeText {
  number: number;
  slug: string;
  difficulty: "easy" | "medium" | "hard";
  /** The statement's paragraphs, in order, as plain text. */
  statement: string[];
  /** LeetCode's own "Explanation:" line under each example, in order. Often the rule in words. */
  explanations: string[];
  /** The lines under "Constraints:", as plain text. */
  constraints: string[];
  /** Where it came from, for the record and for the page's attribution. */
  source: string;
  fetchedAt: string;
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  le: "≤",
  ge: "≥",
  ne: "≠",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  times: "×",
  minus: "−",
};

/** HTML to one line of text: tags dropped, entities decoded, spaces collapsed. */
export function textOf(html: string): string {
  return html
    .replace(/<sup>([\s\S]*?)<\/sup>/gi, (_whole: string, inner: string) => {
      // "10^5" for an exponent, but "ith" for an ordinal: only digits get a caret.
      const clean = inner.replace(/<[^>]+>/g, "").trim();
      return /^\d+$/.test(clean) ? "^" + clean : clean;
    })
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (whole, name: string) => ENTITIES[name.toLowerCase()] ?? whole)
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Pull the statement and the constraints out of `question.content`.
 *
 * LeetCode's HTML is regular: `<p>` paragraphs, `<pre>` example blocks, and a
 * `<p><strong>Constraints:</strong></p>` followed by a `<ul>`. The examples are
 * not taken from here: the repo writes its own, and the gates check against them.
 */
/** The "Explanation:" lines under the examples, in order. splitContent drops them with the rest of the example blocks. */
export function explanationsOf(html: string): string[] {
  const found: string[] = [];
  for (const block of html.matchAll(/<(p|pre)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const text = textOf(block[2]);
    const match = /^explanation\s*:\s*(.+)$/i.exec(text);
    if (match?.[1]) found.push(match[1].trim());
  }
  return found;
}

export function splitContent(html: string): { statement: string[]; constraints: string[] } {
  const statement: string[] = [];
  const constraints: string[] = [];
  const followUps: string[] = [];
  let seenConstraints = false;
  let constraintsTaken = false;
  // Examples arrive either as <pre> blocks or as paragraphs starting "Input:";
  // either way they are the page's, not ours, so the statement stops there.
  let inExamples = false;

  const blocks = html.matchAll(/<(p|ul|ol|pre)\b[^>]*>([\s\S]*?)<\/\1>/gi);
  for (const block of blocks) {
    const tag = block[1].toLowerCase();
    const inner = block[2];
    if (tag === "pre") continue;
    if (tag === "ul" || tag === "ol") {
      if (seenConstraints && !constraintsTaken) {
        for (const item of inner.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)) {
          const text = textOf(item[1]);
          if (text !== "") constraints.push(text);
        }
        constraintsTaken = true;
      }
      continue;
    }
    const text = textOf(inner);
    if (text === "" || text === " ") continue;
    if (/^constraints:\s*$/i.test(text)) {
      seenConstraints = true;
      continue;
    }
    if (/^example\s+\d+\s*:/i.test(text)) {
      inExamples = true;
      continue;
    }
    if (inExamples && /^(input|output|explanation)\s*:/i.test(text)) continue;
    if (inExamples && !seenConstraints) continue;
    if (/^follow\s*up\s*:/i.test(text)) {
      followUps.push(text);
      continue;
    }
    if (seenConstraints) {
      // A note after the constraints is still part of the problem's words.
      followUps.push(text);
      continue;
    }
    statement.push(text);
  }

  return { statement: [...statement, ...followUps], constraints };
}

function difficultyOf(value: string): LeetCodeText["difficulty"] | null {
  const lower = value.toLowerCase();
  return lower === "easy" || lower === "medium" || lower === "hard" ? lower : null;
}

export interface FetchOptions {
  timeoutMs?: number;
  /** Tries after the first, for a transient network error. */
  retries?: number;
  fetchImpl?: typeof fetch;
}

/** The problem's words, or null when LeetCode could not give them. */
export async function fetchLeetCodeText(
  slug: string,
  options: FetchOptions = {},
): Promise<LeetCodeText | null> {
  const timeoutMs = options.timeoutMs ?? 15_000;
  const retries = options.retries ?? 1;
  const doFetch = options.fetchImpl ?? fetch;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), timeoutMs);
    try {
      const response = await doFetch(ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Referer: "https://leetcode.com/problems/" + slug + "/",
          "User-Agent": "leetlens-generate/1.0 (+https://github.com/bwazik/LeetLens)",
        },
        body: JSON.stringify({ query: QUERY, variables: { titleSlug: slug } }),
        signal: abort.signal,
      });
      if (!response.ok) throw new Error("HTTP " + String(response.status));
      const parsed = Reply.safeParse(await response.json());
      const question = parsed.success ? parsed.data.data?.question : null;
      if (!question || !question.content) return null;
      const difficulty = difficultyOf(question.difficulty);
      if (!difficulty) return null;
      const { statement, constraints } = splitContent(question.content);
      if (statement.length === 0) return null;
      return {
        number: Number(question.questionFrontendId),
        slug,
        difficulty,
        statement,
        explanations: explanationsOf(question.content),
        constraints,
        source: "https://leetcode.com/problems/" + slug + "/",
        fetchedAt: new Date().toISOString().slice(0, 10),
      };
    } catch (error) {
      if (attempt === retries) {
        console.warn(
          "leetcode: no text for " + slug + " (" + String((error as Error).message) + ")",
        );
        return null;
      }
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

/** Write the fetched text into the problem's folder as content.json. */
export function writeContentJson(dir: string, text: LeetCodeText): string {
  const file = path.join(dir, "content.json");
  writeFileSync(file, JSON.stringify(text, null, 2) + "\n");
  return file;
}
