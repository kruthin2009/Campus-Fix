import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

vi.mock("../../src/context/AuthContext", () => ({ useAuth: () => ({ firebaseUser: null, profile: null, status: "ready" }) }));
vi.mock("../../src/services/authService", () => ({ logout: vi.fn() }));

import { PublicHomePage } from "../../src/pages/PublicHomePage";
import { ThemeProvider } from "../../src/context/ThemeContext";
import { ToastProvider } from "../../src/context/ToastContext";

function renderHome() {
  return render(<MemoryRouter><ThemeProvider><ToastProvider><PublicHomePage /></ToastProvider></ThemeProvider></MemoryRouter>);
}

describe("public landing page", () => {
  it("opens directly with no intro gate or Enter button", () => {
    renderHome();
    expect(screen.getByRole("heading", { level: 1, name: "CampusFix" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /enter/i })).not.toBeInTheDocument();
  });

  it("navigation links point at sections that exist", () => {
    const { container } = renderHome();
    const navs = screen.getAllByRole("navigation", { name: "Page sections" });
    expect(navs).toHaveLength(2); // desktop links + mobile tab bar
    navs.forEach((nav) => {
      within(nav).getAllByRole("link").forEach((link) => {
        const id = link.getAttribute("href")!.slice(1);
        expect(container.querySelector(`#${id}`), `section #${id}`).not.toBeNull();
      });
    });
  });

  it("shows the team in the required order with their original portraits", () => {
    renderHome();
    const team = within(document.getElementById("team")!);
    const names = team.getAllByRole("img").map((img) => img.getAttribute("alt"));
    expect(names).toEqual([
      "Portrait of Kruthin Kumar",
      "Portrait of Aniket",
      "Portrait of Paruchuri Yeshaswini",
      "Portrait of Om Prakash",
    ]);
  });

  it("renders the complete handwritten signature, labelled for assistive tech", () => {
    const { container } = renderHome();
    expect(screen.getByRole("img", { name: /CampusFix — handwritten signature/ })).toBeInTheDocument();
    expect(container.querySelectorAll(".cfx-signature__ink path")).toHaveLength(9); // C-a-m-p-u-s-F-i-x
  });

  it("labels campus photographs as illustrative", () => {
    renderHome();
    expect(screen.getAllByText("Illustrative scene")).toHaveLength(3);
  });

  it("sends signed-out visitors to sign in", () => {
    renderHome();
    const links = screen.getAllByRole("link", { name: /Sign in to CampusFix/ });
    expect(links.length).toBeGreaterThan(0);
    links.forEach((link) => expect(link).toHaveAttribute("href", "/login"));
  });
});
