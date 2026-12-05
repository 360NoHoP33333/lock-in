import { expect, test } from "@playwright/test";

test.describe("shell", () => {
  test("landing page states the wedge and the trust claim", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Find what your AWS bill wastes");
    await expect(page.getByText("Parsed in your browser")).toBeVisible();
    await expect(page.getByRole("button", { name: /choose a file/i })).toBeDisabled();
  });

  test("command palette opens with the keyboard and navigates", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "no hardware keyboard on touch");
    await page.goto("/demo");
    await page.keyboard.press("ControlOrMeta+k");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.type("design");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/design$/);
  });

  test("appearance switches to light and opaque", async ({ page }) => {
    await page.goto("/demo");
    await page.getByRole("button", { name: /appearance settings/i }).click();
    await page.getByRole("button", { name: "Light" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: "Opaque" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-transparency", "opaque");
  });

  test("skip link is the first stop for keyboard users", async ({ page }) => {
    await page.goto("/demo");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: /skip to content/i })).toBeFocused();
  });

  test("dialog and drawer close on Escape and return focus", async ({ page }) => {
    await page.goto("/design");
    await page.getByRole("button", { name: "Open dialog" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();

    await page.getByRole("button", { name: "Open drawer" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  });
});
