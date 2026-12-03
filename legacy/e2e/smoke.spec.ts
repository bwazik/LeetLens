import { expect, test, type Page } from "@playwright/test";

/**
 * The smoke test: every approach of every problem, every step, forwards and back,
 * in a real browser. Any console error, any console warning (React's duplicate-key
 * warning is a warning), and any uncaught page error fails the run.
 *
 * `approaches` is empty for a problem that has only one, which is also the case
 * where the page must not draw a chip row at all.
 */
const PROBLEMS = [
  {
    id: "decode-string-394",
    label: "394 · Decode String",
    approaches: ["stack", "count-build"],
  },
  { id: "two-sum-167", label: "167 · Two Sum II", approaches: ["two-pointers", "brute-force"] },
  { id: "level-order-102", label: "102 · Level Order", approaches: [] },
];

function watchForProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on("console", (message) => {
    const type = message.type();
    if (type === "error" || type === "warning") problems.push(`${type}: ${message.text()}`);
  });
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
  return problems;
}

async function totalSteps(page: Page): Promise<number> {
  const max = await page.getByTestId("scrub").getAttribute("max");
  return Number(max ?? "0") + 1;
}

for (const problem of PROBLEMS) {
  const cases: Array<string | null> = problem.approaches.length > 0 ? problem.approaches : [null];
  for (const approach of cases) {
    const name = approach ? `${problem.label} · ${approach}` : problem.label;
    test(`${name}: walks every step forward and back`, async ({ page }) => {
      const problems = watchForProblems(page);

      await page.goto("/");
      await page.getByTestId(`demo-${problem.id}`).click();
      await expect(page.getByTestId("plan-meta")).toBeVisible();

      if (approach) {
        await page.getByTestId(`approach-${approach}`).click();
        await expect(page.getByTestId(`approach-${approach}`)).toHaveAttribute(
          "aria-pressed",
          "true",
        );
        await expect(page.getByTestId("approach-summary")).not.toBeEmpty();
      } else {
        await expect(page.getByTestId("approach-bar")).toHaveCount(0);
      }

      const total = await totalSteps(page);
      expect(total).toBeGreaterThan(1);
      expect(total).toBeLessThanOrEqual(16);

      // The source panel is collapsed by default; open it so the highlighted line
      // is checked on every step, not just the drawing.
      await page.getByTestId("code-toggle").click();

      for (let step = 0; step < total; step++) {
        await expect(page.getByTestId("counter")).toContainText(`${step + 1} / ${total}`);
        await expect(page.getByTestId("note")).not.toBeEmpty();
        const active = page.getByTestId("code-active");
        await expect(active.first()).toBeVisible();
        // Each beat lands on one shown line, so exactly one line is highlighted.
        await expect(active).toHaveCount(1);
        if (step < total - 1) await page.getByRole("button", { name: "Next" }).click();
      }

      for (let step = total - 2; step >= 0; step--) {
        await page.getByRole("button", { name: "Previous" }).click();
        await expect(page.getByTestId("counter")).toContainText(`${step + 1} / ${total}`);
        await expect(page.getByTestId("code-active").first()).toBeVisible();
      }

      expect(problems).toEqual([]);
    });
  }
}
