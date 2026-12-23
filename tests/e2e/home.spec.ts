import { expect, test } from "@playwright/test";

test.describe("starter routes", () => {
  test("home page and health endpoint respond", async ({ page, request }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Project Template/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Ship accessible, observable, privacy-aware web apps faster.",
    );

    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(await response.json()).toEqual({ status: "ok", service: "project-template" });
  });

  test("legal draft pages are reachable from the footer", async ({ page }) => {
    const pages = [
      ["Privacy", "/privacy", "Privacy notice (draft)"],
      ["Terms", "/terms", "Terms of service (draft)"],
      ["Cookies", "/cookies", "Cookie notice (draft)"],
      ["Accessibility", "/accessibility", "Accessibility statement (draft)"],
    ] as const;

    for (const [label, pathname, heading] of pages) {
      await page.goto("/");
      await page
        .getByRole("navigation", { name: "Legal" })
        .getByRole("link", { name: label, exact: true })
        .click();
      await expect(page).toHaveURL(new RegExp(`${pathname}$`));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    }
  });

  test("skip link moves keyboard focus to main content", async ({ page }) => {
    await page.goto("/");

    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await expect(skipLink).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
  });
});
