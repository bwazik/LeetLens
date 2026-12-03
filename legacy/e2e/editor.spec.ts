import { expect, test } from "@playwright/test";

/**
 * The listing edit, in a real browser: type a line, see it marked scratch and
 * marked changed, copy the file's own literal out of it, reset it back. The
 * clipboard is real, so the copy is checked as the text a paste would produce.
 */
test.use({ permissions: ["clipboard-read", "clipboard-write"] });

test("types, marks, copies and resets the listing", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") {
      problems.push(message.type() + ": " + message.text());
    }
  });
  page.on("pageerror", (error) => problems.push("pageerror: " + error.message));

  await page.goto("/");
  await page.getByTestId("code-toggle").click();
  await page.getByTestId("code-edit").click();

  const line = page.getByTestId("code-edit-1");
  const committed = await line.inputValue();
  expect(await page.getByTestId("scratch-badge").count()).toBe(0);

  await line.fill("    // typed by hand");

  const badge = page.getByTestId("scratch-badge");
  await expect(badge).toBeVisible();
  await expect(badge).toContainText("not saved");
  await expect(badge).toContainText("1 line changed");
  await expect(page.getByTestId("code-changed-1")).toBeVisible();
  await expect(page.getByTestId("code-changed-0")).toHaveCount(0);

  await page.getByTestId("code-copy").click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.startsWith("const CSHARP = [\n")).toBe(true);
  expect(copied.endsWith("];\n")).toBe(true);
  expect(copied).toContain('  "    // typed by hand",');
  // One line per listing line, plus the declaration and the closing bracket.
  expect(copied.split("\n").length).toBe((await page.locator(".code__line").count()) + 3);

  await page.getByTestId("code-reset").click();
  await expect(page.getByTestId("scratch-badge")).toHaveCount(0);
  await expect(page.getByTestId("code-changed-1")).toHaveCount(0);
  await expect(line).toHaveValue(committed);

  // A reload is the only thing that ends an edit, and it does end it.
  await line.fill("    // typed again");
  await expect(page.getByTestId("scratch-badge")).toBeVisible();
  await page.reload();
  await page.getByTestId("code-toggle").click();
  await expect(page.getByTestId("scratch-badge")).toHaveCount(0);

  expect(problems).toEqual([]);
});
