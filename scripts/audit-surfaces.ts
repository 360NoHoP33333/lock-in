/**
 * Glass surface budget, measured in a browser.
 *
 * "≤5 blurred surfaces per viewport, ≤3 on mobile" is only meaningful if it is
 * counted on screen, so this launches Chromium and measures what is actually
 * visible at 1440x900 and 390x844 — not what exists in the DOM.
 *
 * If a browser is unavailable (common in a bare sandbox), the script says so and
 * exits 0; CI installs Chromium, so the gate still runs there. It never pretends
 * to have measured something it did not.
 */
import { chromium } from "@playwright/test";

const BASE = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";
const ROUTES = ["/", "/demo", "/design"];
const EXEMPT = new Set(["/design"]);

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900, limit: 5 },
  { name: "mobile", width: 390, height: 844, limit: 3 },
];

async function main(): Promise<void> {
  let browser;
  try {
    browser = await chromium.launch();
  } catch (error) {
    console.warn(
      "SKIPPED: no Chromium available in this environment.\n" +
        "Install with `pnpm exec playwright install chromium`; CI runs this gate.",
    );
    console.warn(String(error).split("\n")[0]);
    return;
  }

  let failures = 0;

  try {
    for (const viewport of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        deviceScaleFactor: 1,
        ...(viewport.name === "mobile" ? { isMobile: true, hasTouch: true } : {}),
      });
      const page = await context.newPage();

      for (const route of ROUTES) {
        await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
        const count = await page.evaluate(() => {
          return Array.from(document.querySelectorAll<HTMLElement>("[data-glass]")).filter((node) => {
            const rect = node.getBoundingClientRect();
            const visible =
              rect.bottom > 0 &&
              rect.right > 0 &&
              rect.top < window.innerHeight &&
              rect.left < window.innerWidth;
            const blurred = getComputedStyle(node).backdropFilter !== "none";
            return visible && blurred;
          }).length;
        });

        const exempt = EXEMPT.has(route);
        const ok = exempt || count <= viewport.limit;
        if (!ok) failures += 1;
        console.log(
          `${ok ? "PASS" : "FAIL"}  ${viewport.name.padEnd(7)} ${route.padEnd(8)} ${count} surface(s)${exempt ? "  (gallery, exempt)" : ` / limit ${viewport.limit}`}`,
        );
      }

      await context.close();
    }
  } finally {
    await browser.close();
  }

  if (failures > 0) {
    console.error(`\n${failures} route/breakpoint pair(s) over the glass budget.`);
    process.exit(1);
  }
  console.log("\nGlass budget respected on every measured route.");
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});

