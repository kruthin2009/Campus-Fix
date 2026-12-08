import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const m = vi.hoisted(() => ({
  auth: { value: {} as Record<string, unknown> },
  signInWithGoogle: vi.fn(),
  loginWithEmail: vi.fn(),
}));

vi.mock("../../src/context/AuthContext", () => ({ useAuth: () => ({ ...m.auth.value, signInWithGoogle: m.signInWithGoogle }) }));
vi.mock("../../src/services/authService", () => ({ loginWithEmail: m.loginWithEmail }));
vi.mock("../../src/components/layout/PortalLayout", () => ({ APP_VERSION: "test" }));
vi.mock("../../src/components/common/ThemeToggle", () => ({ ThemeToggle: () => null }));

import { LoginPage } from "../../src/pages/auth/LoginPage";

const signedOut = { firebaseUser: null, profile: null, status: "ready" };
const google = { uid: "g1", providerData: [{ providerId: "google.com" }] };
const password = { uid: "p1", providerData: [{ providerId: "password" }] };

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={<p>admin portal</p>} />
        <Route path="/worker" element={<p>worker portal</p>} />
        <Route path="/student" element={<p>student portal</p>} />
        <Route path="/complete-profile" element={<p>onboarding</p>} />
        <Route path="/profile-missing" element={<p>profile missing</p>} />
        <Route path="*" element={<p>other</p>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => { vi.clearAllMocks(); m.auth.value = signedOut; });

describe("Login page: Continue with Google", () => {
  it("shows the Google button alongside the untouched email/password form", () => {
    renderLogin();
    expect(screen.getByRole("button", { name: /continue with google/i })).toBeEnabled();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /forgot password/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /create a student account/i })).toBeInTheDocument();
  });

  it("starts Google sign-in on click and locks the form while the popup is open", async () => {
    let resolve!: (v: unknown) => void;
    m.signInWithGoogle.mockReturnValue(new Promise((r) => { resolve = r; }));
    renderLogin();
    await userEvent.click(screen.getByRole("button", { name: /continue with google/i }));
    expect(m.signInWithGoogle).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /opening google/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeDisabled();
    resolve({ status: "signed-in", user: google });
  });

  it("cancelling the popup shows a calm notice, not an error, and re-enables the button", async () => {
    m.signInWithGoogle.mockResolvedValue({ status: "cancelled" });
    renderLogin();
    await userEvent.click(screen.getByRole("button", { name: /continue with google/i }));
    expect(await screen.findByRole("status")).toHaveTextContent(/cancelled/i);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /continue with google/i })).toBeEnabled();
  });

  it("shows the friendly message for failures (domain, network, conflict…) and recovers", async () => {
    m.signInWithGoogle.mockRejectedValue(new Error("This website is not authorized in Firebase Authentication."));
    renderLogin();
    await userEvent.click(screen.getByRole("button", { name: /continue with google/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/not authorized/i);
    expect(screen.getByRole("button", { name: /continue with google/i })).toBeEnabled();
  });

  it("email/password sign-in still works and does not call Google", async () => {
    m.loginWithEmail.mockResolvedValue({ uid: "p1" });
    renderLogin();
    await userEvent.type(screen.getByLabelText("Email"), "me@campus.edu");
    await userEvent.type(screen.getByLabelText("Password"), "secret123");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(m.loginWithEmail).toHaveBeenCalledWith("me@campus.edu", "secret123");
    expect(m.signInWithGoogle).not.toHaveBeenCalled();
  });

  it("email/password errors still render", async () => {
    m.loginWithEmail.mockRejectedValue(new Error("No account found with that email and password."));
    renderLogin();
    await userEvent.type(screen.getByLabelText("Email"), "me@campus.edu");
    await userEvent.type(screen.getByLabelText("Password"), "bad");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/no account found/i);
  });
});

describe("Login page: redirect after authentication follows the STORED role", () => {
  it.each([
    ["admin", "admin portal"], ["administrative", "admin portal"], ["administrator", "admin portal"],
    ["operations", "worker portal"], ["student", "student portal"],
  ])("%s -> %s", async (role, text) => {
    m.auth.value = { firebaseUser: google, profile: { uid: "g1", role }, status: "ready" };
    renderLogin();
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it("Google user with no profile -> student onboarding", async () => {
    m.auth.value = { firebaseUser: google, profile: null, status: "profile-missing" };
    renderLogin();
    expect(await screen.findByText("onboarding")).toBeInTheDocument();
  });

  it("email/password user with no profile -> existing profile-missing page", async () => {
    m.auth.value = { firebaseUser: password, profile: null, status: "profile-missing" };
    renderLogin();
    expect(await screen.findByText("profile missing")).toBeInTheDocument();
  });

  it("shows a loading screen while the profile is being read", () => {
    m.auth.value = { firebaseUser: google, profile: null, status: "loading" };
    renderLogin();
    expect(screen.getByText(/loading your account/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /continue with google/i })).not.toBeInTheDocument();
  });
});

describe("Profile-missing page", () => {
  it("sends Google users to onboarding and leaves password users on the existing page", async () => {
    vi.resetModules();
    const { ProfileMissingPage } = await import("../../src/pages/auth/ProfileMissingPage");
    m.auth.value = { firebaseUser: google, profile: null, status: "profile-missing" };
    const { unmount } = render(
      <MemoryRouter initialEntries={["/profile-missing"]}>
        <Routes>
          <Route path="/profile-missing" element={<ProfileMissingPage />} />
          <Route path="/complete-profile" element={<p>onboarding</p>} />
        </Routes>
      </MemoryRouter>
    );
    await waitFor(() => expect(screen.getByText("onboarding")).toBeInTheDocument());
    unmount();

    m.auth.value = { firebaseUser: password, profile: null, status: "profile-missing" };
    render(
      <MemoryRouter initialEntries={["/profile-missing"]}>
        <Routes>
          <Route path="/profile-missing" element={<ProfileMissingPage />} />
          <Route path="/complete-profile" element={<p>onboarding</p>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByRole("heading", { name: /account not set up/i })).toBeInTheDocument();
  });
});
