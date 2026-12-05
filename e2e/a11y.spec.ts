import { expect, test } from "@playwright/test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const AXE_PATH = require.resolve("axe-core/axe.min.js");
const ROUTES = ["/", "/demo", "/design"];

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
}
