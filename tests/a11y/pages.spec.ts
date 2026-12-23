import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const routes = ["/", "/privacy", "/terms", "/cookies", "/accessibility"] as const;

for (const route of routes) {
  test(`axe finds no WCAG A/AA violations on ${route}`, async ({ page }) => {
    await page.goto(route);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"])
      .analyze();

    const violations = results.violations.map(
      (violation) =>
        `${violation.id}: ${violation.help} (${violation.nodes.length} node(s), impact: ${violation.impact ?? "unknown"})`,
    );

    expect(violations).toEqual([]);
  });
}
