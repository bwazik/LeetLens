#!/usr/bin/env node
/**
 * M3 spike, temporary: does LeetCode's GraphQL answer from this environment?
 * Prints one JSON line per problem: what came back, and the shapes the plan's
 * facts stage depends on (metaData, exampleTestcases, <pre> Output blocks).
 * No dependencies, plain node: node scripts/leetcode/spike.mjs
 */

const SLUGS = [
  "container-with-most-water", // 11, integer[] -> integer
  "largest-rectangle-in-histogram", // 84, Hard
  "sliding-window-maximum", // 239, two params
  "daily-temperatures", // 739, three examples
  "decode-string", // 394, string with entities in content
  "minimum-path-sum", // 64, integer[][] grid
  "min-stack", // 155, design: classname + systemdesign
  "merge-sorted-array", // 88, return type void
  "path-sum", // 112, TreeNode
  "merge-two-sorted-lists", // 21, ListNode
];

const QUERY =
  "query q($slug: String!) { question(titleSlug: $slug) { questionFrontendId title titleSlug difficulty metaData exampleTestcases content } }";

async function fetchQuestion(slug) {
  const response = await fetch("https://leetcode.com/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent":
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
      Referer: "https://leetcode.com/problems/" + slug + "/",
    },
    body: JSON.stringify({ query: QUERY, variables: { slug } }),
  });
  return { status: response.status, body: await response.text() };
}

function stripHtml(text) {
  return text.replace(/<[^>]*>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();
}

const results = [];
for (const slug of SLUGS) {
  let row;
  try {
    const { status, body } = await fetchQuestion(slug);
    const question = JSON.parse(body).data?.question;
    if (!question) {
      row = { slug, status, ok: false, detail: body.slice(0, 160) };
    } else {
      const pres = [...(question.content ?? "").matchAll(/<pre>([\s\S]*?)<\/pre>/g)].map((m) => m[1]);
      const outputs = pres
        .map((pre) => pre.match(/Output:\s*([^\n]*)/))
        .map((m) => (m ? stripHtml(m[1]) : null));
      const meta = JSON.parse(question.metaData || "{}");
      results.push({
        slug,
        status,
        ok: true,
        number: Number(question.questionFrontendId),
        difficulty: question.difficulty,
        meta,
        testcaseLines: (question.exampleTestcases ?? "").split("\n").length,
        preBlocks: pres.length,
        outputs,
      });
      row = null;
    }
  } catch (error) {
    row = { slug, ok: false, error: String(error?.message ?? error) };
  }
  if (row) results.push(row);
  await new Promise((r) => setTimeout(r, 400));
}
console.log(JSON.stringify({ env: process.env.LEETLENS_SPIKE_ENV ?? "unknown", results }, null, 1));
