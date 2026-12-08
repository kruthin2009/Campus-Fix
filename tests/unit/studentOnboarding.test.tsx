import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const m = vi.hoisted(() => ({
  auth: { value: {} as Record<string, unknown> },
  completeStudentProfile: vi.fn(),
  refreshProfile: vi.fn(),
  getUserProfile: vi.fn(),
  logout: vi.fn(),
}));

vi.mock("../../src/context/AuthContext", () => ({
  useAuth: () => ({ ...m.auth.value, completeStudentProfile: m.completeStudentProfile, refreshProfile: m.refreshProfile }),
}));
vi.mock("../../src/services/userService", () => ({ getUserProfile: m.getUserProfile }));
vi.mock("../../src/services/authService", async () => {
  // Keep the REAL validation; only stub sign-out.
  const real = await vi.importActual<typeof import("../../src/services/authService")>("../../src/services/authService");
  return { validateStudentOnboarding: real.validateStudentOnboarding, logout: m.logout };
});
vi.mock("../../src/components/common/ThemeToggle", () => ({ ThemeToggle: () => null }));

import { StudentOnboardingPage } from "../../src/pages/auth/StudentOnboardingPage";

const googleUser = { uid: "g1", email: "asha@gmail.com", displayName: "Asha Rao", providerData: [{ providerId: "google.com" }] };
const missing = { firebaseUser: googleUser, profile: null, status: "profile-missing" };

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/complete-profile"]}>
      <Routes>
        <Route path="/complete-profile" element={<StudentOnboardingPage />} />
        <Route path="/login" element={<p>login page</p>} />
        <Route path="/admin" element={<p>admin portal</p>} />
        <Route path="/student" element={<p>student portal</p>} />
        <Route path="/profile-missing" element={<p>profile missing</p>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  m.auth.value = missing;
  m.getUserProfile.mockResolvedValue(null);
  m.completeStudentProfile.mockResolvedValue(undefined);
  m.refreshProfile.mockResolvedValue(undefined);
});

describe("Student onboarding", () => {
  it("shows the form prefilled from Google, with a read-only email", async () => {
    renderPage();
    expect(await screen.findByLabelText(/full name/i)).toHaveValue("Asha Rao");
    expect(screen.getByLabelText(/google account email/i)).toHaveValue("asha@gmail.com");
    expect(screen.getByLabelText(/google account email/i)).toHaveAttribute("readonly");
    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument();
  });

  it("validates before saving", async () => {
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: /complete profile/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/student id/i);
    expect(m.completeStudentProfile).not.toHaveBeenCalled();
  });

  it("submits only student fields — never a role", async () => {
    renderPage();
    await screen.findByLabelText(/full name/i);
    await userEvent.type(screen.getByLabelText(/student id/i), "S-1");
    await userEvent.type(screen.getByLabelText(/roll number/i), "R-1");
    await userEvent.type(screen.getByLabelText(/room number/i), "204");
    await userEvent.type(screen.getByLabelText(/^class/i), "B.Tech");
    await userEvent.type(screen.getByLabelText(/semester/i), "3");
    await userEvent.click(screen.getByRole("button", { name: /complete profile/i }));
    await waitFor(() => expect(m.completeStudentProfile).toHaveBeenCalledTimes(1));
    const payload = m.completeStudentProfile.mock.calls[0][0];
    expect(Object.keys(payload).sort()).toEqual(["className", "name", "phone", "rollNumber", "roomNumber", "semester", "studentId"]);
    expect(payload).not.toHaveProperty("role");
  });

  it("shows a save failure and lets the person retry", async () => {
    m.completeStudentProfile.mockRejectedValue(new Error("We couldn't save your profile. Please try again."));
    renderPage();
    await screen.findByLabelText(/full name/i);
    for (const [label, v] of [[/student id/i, "S"], [/roll number/i, "R"], [/room number/i, "1"], [/^class/i, "C"], [/semester/i, "3"]] as const) {
      await userEvent.type(screen.getByLabelText(label), v);
    }
    await userEvent.click(screen.getByRole("button", { name: /complete profile/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't save/i);
    expect(screen.getByRole("button", { name: /complete profile/i })).toBeEnabled();
  });

  it("does not offer the form when a profile already exists on the server; reloads it instead", async () => {
    m.getUserProfile.mockResolvedValue({ uid: "g1", role: "administrator" });
    renderPage();
    await waitFor(() => expect(m.refreshProfile).toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: /complete profile/i })).not.toBeInTheDocument();
  });

  it("a failed profile read shows a retry panel, NOT the form", async () => {
    m.getUserProfile.mockRejectedValueOnce(new Error("offline"));
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't verify/i);
    expect(screen.queryByRole("button", { name: /complete profile/i })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(await screen.findByLabelText(/full name/i)).toBeInTheDocument();
  });

  it("bounces people who already have a profile to the portal for their stored role", async () => {
    m.auth.value = { firebaseUser: googleUser, profile: { uid: "g1", role: "administrator" }, status: "ready" };
    renderPage();
    expect(await screen.findByText("admin portal")).toBeInTheDocument();
  });

  it("sends signed-out visitors to sign-in and email/password users to the existing page", async () => {
    m.auth.value = { firebaseUser: null, profile: null, status: "ready" };
    const first = renderPage();
    expect(await screen.findByText("login page")).toBeInTheDocument();
    first.unmount();

    m.auth.value = { firebaseUser: { uid: "p1", providerData: [{ providerId: "password" }] }, profile: null, status: "profile-missing" };
    renderPage();
    expect(await screen.findByText("profile missing")).toBeInTheDocument();
  });

  it("lets the person switch accounts", async () => {
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: /use a different account/i }));
    expect(m.logout).toHaveBeenCalled();
    expect(await screen.findByText("login page")).toBeInTheDocument();
  });
});
