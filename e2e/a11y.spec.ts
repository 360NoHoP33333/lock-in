import { expect, test } from "@playwright/test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const AXE_PATH = require.resolve("axe-core/axe.min.js");

const ROUTES = ["/", "/demo", "/design"];

/**
 * Page-level axe in a real browser, both themes. Colour contrast is included
 * here because the browser can composite the glass; it is excluded from the
 * jsdom pass for exactly that reason.
 */
for (const route of ROUTES) {
  for (const theme of ["dark", "light"] as const) {
    test(`${route} has no axe violations (${theme})`, async ({ page }) => {
      await page.addInitScript((value) => {
        window.localStorage.setItem("lockin.theme", value);
      }, theme);

      await page.goto(route);
      await page.addScriptTag({ path: AXE_PATH });

      const results = await page.evaluate(async () => {
        const axe = (window as unknown as { axe: { run: (c: Document, o: unknown) => Promise<{ violations: Array<{ id: string; nodes: Array<{ html: string }> }> }> } }).axe;
        const outcome = await axe.run(document, {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
        });
        return outcome.violations.map((violation) => ({
          id: violation.id,
          nodes: violation.nodes.map((node) => node.html).slice(0, 3),
        }));
      });

      expect(results).toEqual([]);
    });
  }

  test(`${route} keeps glass within budget for this breakpoint`, async ({ page }, testInfo) => {
    test.skip(route === "/design", "the design gallery is the one exempt surface");
    await page.goto(route);

    const limit = testInfo.project.name === "mobile" ? 3 : 5;
    const visible = await page.evaluate(() => {
      return Array.from(document.querySelectorAll<HTMLElement>("[data-glass]")).filter((node) => {
        const rect = node.getBoundingClientRect();
        const inViewport =
          rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth;
        return inViewport && getComputedStyle(node).backdropFilter !== "none";
      }).length;
    });

    expect(visible, `${route} shows ${visible} blurred surfaces, budget ${limit}`).toBeLessThanOrEqual(limit);
  });
}
