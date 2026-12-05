// M3 spike, temporary: does LeetCode's GraphQL answer from Vercel?
// Read-only, fixed slugs, no input; removed once the spike is done.
export const runtime = "nodejs";
export const maxDuration = 60;

const SLUGS = [
  "container-with-most-water",
  "largest-rectangle-in-histogram",
  "sliding-window-maximum",
  "daily-temperatures",
  "decode-string",
  "minimum-path-sum",
  "min-stack",
  "merge-sorted-array",
  "path-sum",
  "merge-two-sorted-lists",
];

const QUERY =
  "query q($slug: String!) { question(titleSlug: $slug) { questionFrontendId title titleSlug difficulty metaData exampleTestcases content } }";

export async function GET() {
  const results = [];
  for (const slug of SLUGS) {
    try {
      const response = await fetch("https://leetcode.com/graphql", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent":
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
          Referer: "https://leetcode.com/problems/" + slug + "/",
        },
        body: JSON.stringify({ query: QUERY, variables: { slug } }),
        cache: "no-store",
      });
      const body = await response.text();
      const question = JSON.parse(body).data?.question;
      results.push(
        question
          ? {
              slug,
              status: response.status,
              ok: true,
              number: Number(question.questionFrontendId),
              meta: JSON.parse(question.metaData || "{}"),
              testcaseLines: (question.exampleTestcases ?? "").split("\n").length,
              preBlocks: (question.content?.match(/<pre>/g) ?? []).length,
            }
          : { slug, status: response.status, ok: false, detail: body.slice(0, 160) },
      );
    } catch (error) {
      results.push({ slug, ok: false, error: String((error as Error).message ?? error) });
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  return Response.json({ env: "vercel", results });
}
