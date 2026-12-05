/**
 * Audit both the source budget (all data-glass DOM nodes) and first-paint budget
 * (nodes intersecting the viewport in the first animation frame), at desktop
 * 1440×900 and mobile 390×844. The /design gallery is capped at 12, never skipped.
 */
import { chromium } from "@playwright/test";

const BASE = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";
const ROUTES = ["/", "/demo", "/design"];
const PRODUCT_LIMIT = new Set(["/design"]);

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900, limit: 5 },
  { name: "mobile", width: 390, height: 844, limit: 3 },
];

async function isServerReady(): Promise<boolean> {
  try {
    const response = await fetch(BASE, { signal: AbortSignal.timeout(1000) });
    return response.ok;
  } catch {
    return false;
  }
}

async function main(): Promise<void> {
  let browser;
  try {
    browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  } catch (error) {
    console.error("FAIL: Chromium is required; install with `pnpm exec playwright install chromium`.");
    console.error(String(error).split("\n")[0]);
    process.exit(1);
  }

  let failures = 0;
  try {
    if (!(await isServerReady())) {
      throw new Error(`No production server at ${BASE}; start the built app before running the surface audit.`);
    }

    for (const viewport of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        deviceScaleFactor: 1,
        ...(viewport.name === "mobile" ? { isMobile: true, hasTouch: true } : {}),
      });
      const page = await context.newPage();
      await page.addInitScript(() => {
        const target = window as typeof window & {
          __glassAudit?: { domAtDomContentLoaded: number; firstPaintViewport: number | null };
        };
        target.__glassAudit = { domAtDomContentLoaded: 0, firstPaintViewport: null };
        document.addEventListener("DOMContentLoaded", () => {
          const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-glass]"));
          target.__glassAudit!.domAtDomContentLoaded = nodes.length;
          requestAnimationFrame(() => {
            target.__glassAudit!.firstPaintViewport = nodes.filter((node) => {
              const rect = node.getBoundingClientRect();
              const intersects = rect.bottom > 0 && rect.right > 0 && rect.top < innerHeight && rect.left < innerWidth;
              return intersects && getComputedStyle(node).backdropFilter !== "none";
            }).length;
          });
        }, { once: true });
      });

      for (const route of ROUTES) {
        await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
        const measurement = await page.evaluate(async () => {
          const target = window as typeof window & {
            __glassAudit?: { domAtDomContentLoaded: number; firstPaintViewport: number | null };
          };
          const deadline = Date.now() + 5000;
          while (target.__glassAudit?.firstPaintViewport == null && Date.now() < deadline) {
            await new Promise((resolve) => setTimeout(resolve, 50));
          }
          if (target.__glassAudit?.firstPaintViewport == null) {
            throw new Error("First-paint glass measurement did not complete within 5 seconds.");
          }
          const all = Array.from(document.querySelectorAll<HTMLElement>("[data-glass]"));
          return {
            domCount: all.length,
            domAtDomContentLoaded: target.__glassAudit?.domAtDomContentLoaded ?? 0,
            firstPaintViewport: target.__glassAudit?.firstPaintViewport ?? 0,
          };
        });

        const limit = route === "/design" ? 12 : viewport.limit;
        const ok = measurement.domCount <= limit && measurement.firstPaintViewport <= limit;
        if (!ok) failures += 1;
        console.log(
          `${ok ? "PASS" : "FAIL"} ${viewport.name.padEnd(7)} ${route.padEnd(8)} DOM ${measurement.domCount} (DOMContentLoaded ${measurement.domAtDomContentLoaded}), first-paint viewport ${measurement.firstPaintViewport} / cap ${limit}${route === "/design" ? " (gallery cap)" : ""}`,
        );
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }

  if (failures > 0) {
    console.error(`\n${failures} route/breakpoint pair(s) exceeded their glass cap.`);
    process.exit(1);
  }
  console.log("Glass DOM and first-paint budgets respected on every route.");
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});
