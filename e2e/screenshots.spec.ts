import { expect, test } from "@playwright/test";

const ROUTES = ["/", "/demo", "/design"] as const;
const THEMES = ["dark", "light"] as const;
const TRANSPARENCY = ["full", "opaque"] as const;

test.describe("visual evidence", () => {
  for (const route of ROUTES) {
    for (const theme of THEMES) {
      for (const transparency of TRANSPARENCY) {
        test(`${route} · ${theme} · ${transparency} · reduced motion`, async ({ page }, testInfo) => {
          await page.emulateMedia({ reducedMotion: "reduce" });
          await page.addInitScript(({ themeChoice, transparencyChoice }) => {
            window.localStorage.setItem("lockin.theme", themeChoice);
            window.localStorage.setItem("lockin.transparency", transparencyChoice);
          }, { themeChoice: theme, transparencyChoice: transparency });
          await page.goto(route);
          await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
          await expect(page.locator("html")).toHaveAttribute("data-transparency", transparency);
          await page.screenshot({
            path: testInfo.outputPath(`${testInfo.project.name}-${theme}-${transparency}-${route.slice(1) || "home"}.png`),
            fullPage: true,
            animations: "disabled",
          });
        });
      }
    }
  }
});
