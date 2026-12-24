import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LegalPage } from "@/components/legal-page";
import { SiteHeader } from "@/components/site-header";

describe("starter layout components", () => {
  it("renders legal content inside the skip-link target landmark", () => {
    render(
      <LegalPage title="Privacy (sample)" summary="Sample summary">
        <p>Sample body</p>
      </LegalPage>,
    );

    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    expect(screen.getByRole("heading", { level: 1, name: "Privacy (sample)" })).toBeVisible();
    expect(screen.getByText("Sample body")).toBeVisible();
  });

  it("renders labeled primary navigation with real links", () => {
    render(<SiteHeader />);

    const nav = screen.getByRole("navigation", { name: "Primary" });
    expect(nav).toBeVisible();

    const accessibilityLink = screen.getByRole("link", { name: "Accessibility" });
    expect(accessibilityLink).toHaveAttribute("href", "/accessibility");
  });
});
