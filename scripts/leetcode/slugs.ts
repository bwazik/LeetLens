/**
 * Problem number to title slug.
 *
 * LeetCode's page URL and GraphQL both key on the slug, but people say the
 * number. The index below is committed (scripts/leetcode/slugs.json), so a
 * lookup works offline and survives a LeetCode outage. `fetchIndex` rebuilds it
 * from the problemset list, 100 rows per call.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { NeedsFacts } from "./codec";

const ENDPOINT = "https://leetcode.com/graphql";
const PAGE = 100;
const QUERY =
  'query list($skip: Int!, $limit: Int!) { problemsetQuestionList: questionList(categorySlug: "", limit: $limit, skip: $skip, filters: {}) { total: totalNum data { questionFrontendId titleSlug title paidOnly: isPaidOnly } } }';

export interface SlugRow {
  number: number;
  slug: string;
  title: string;
  paidOnly: boolean;
}
export interface SlugIndex {
  fetchedAt: string;
  total: number;
  problems: SlugRow[];
}

export const INDEX_PATH = path.join(__dirname, "slugs.json");

export function loadIndex(file: string = INDEX_PATH): SlugIndex {
  return JSON.parse(readFileSync(file, "utf8")) as SlugIndex;
}

/** The slug for a front-end number, or needs-facts when the index has no such problem. */
export function slugFor(number: number, index: SlugIndex = loadIndex()): SlugRow {
  const row = index.problems.find((p) => p.number === number);
  if (!row)
    throw new NeedsFacts(
      "unknown-number",
      "no problem " + number + " in the slug index (fetched " + index.fetchedAt + ")",
    );
  return row;
}

type Fetch = typeof fetch;

/** Walks the whole list. Numbers with a non-numeric id are skipped. Stops early if a page comes back empty. */
export async function fetchIndex(
  fetchFn: Fetch = fetch,
  now: () => Date = () => new Date(),
): Promise<SlugIndex> {
  const problems: SlugRow[] = [];
  let total = Infinity;
  for (let skip = 0; skip < total; skip += PAGE) {
    const res = await fetchFn(ENDPOINT, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        referer: "https://leetcode.com/problemset/",
        "user-agent":
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
      },
      body: JSON.stringify({ query: QUERY, variables: { skip, limit: PAGE } }),
    });
    if (!res.ok) throw new Error("LeetCode list answered " + res.status + " at skip " + skip);
    const body = (await res.json()) as {
      data?: {
        problemsetQuestionList?: {
          total: number;
          data: {
            questionFrontendId: string;
            titleSlug: string;
            title: string;
            paidOnly: boolean;
          }[];
        };
      };
    };
    const list = body.data?.problemsetQuestionList;
    if (!list) throw new Error("LeetCode list had no data at skip " + skip);
    total = list.total;
    if (list.data.length === 0) break;
    for (const q of list.data) {
      const number = Number(q.questionFrontendId);
      if (Number.isInteger(number))
        problems.push({ number, slug: q.titleSlug, title: q.title, paidOnly: q.paidOnly });
    }
  }
  problems.sort((a, b) => a.number - b.number);
  return { fetchedAt: now().toISOString(), total, problems };
}
