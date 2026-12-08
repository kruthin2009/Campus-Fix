import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "../../src/context/ThemeContext";
import { ThemeToggle } from "../../src/components/common/ThemeToggle";

describe("theme switch", () => {
  it("defaults to dark and persists the visitor's choice", async () => {
    render(<ThemeProvider><ThemeToggle /></ThemeProvider>);
    const toggle = screen.getByRole("switch", { name: "Dark theme" });
    expect(toggle).toHaveAttribute("aria-checked", "true");
    expect(document.documentElement.dataset.theme).toBe("dark");

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem("campusfix-theme")).toBe("light");
  });

  it("restores a saved light preference", () => {
    localStorage.setItem("campusfix-theme", "light");
    render(<ThemeProvider><ThemeToggle /></ThemeProvider>);
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "false");
    expect(screen.getByText("Light")).toBeInTheDocument();
  });
});
