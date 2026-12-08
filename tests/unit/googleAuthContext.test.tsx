import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";

const m = vi.hoisted(() => ({
  listener: null as null | ((u: unknown) => void | Promise<void>),
  getUserProfile: vi.fn(),
  setDoc: vi.fn(),
  runTransaction: vi.fn(),
  updateDoc: vi.fn(),
}));

vi.mock("../../src/firebase/auth", () => ({
  subscribeToAuthChanges: (cb: (u: unknown) => void) => { m.listener = cb; return () => undefined; },
}));
vi.mock("../../src/services/userService", () => ({ getUserProfile: m.getUserProfile }));
vi.mock("../../src/services/authService", () => ({
  loginWithGoogle: vi.fn(),
  completeStudentOnboarding: vi.fn(),
}));
vi.mock("firebase/firestore", () => ({ setDoc: m.setDoc, runTransaction: m.runTransaction, updateDoc: m.updateDoc }));

import { AuthProvider, useAuth } from "../../src/context/AuthContext";

function Probe() {
  const { status, profile, firebaseUser } = useAuth();
  return <p data-testid="out">{`${status}|${profile?.role ?? "none"}|${firebaseUser?.uid ?? "anon"}`}</p>;
}
async function signInAs(user: unknown) {
  await act(async () => { await m.listener!(user); });
}
const googleUser = { uid: "g1", email: "g@x.test", providerData: [{ providerId: "google.com" }] };

beforeEach(() => { vi.clearAllMocks(); m.listener = null; });

describe("AuthContext with Google-authenticated users", () => {
  it.each(["student", "operations", "administrator", "admin", "administrative"])(
    "keeps the STORED role %s and performs no Firestore write on sign-in",
    async (role) => {
      m.getUserProfile.mockResolvedValue({ uid: "g1", role, name: "Existing" });
      render(<AuthProvider><Probe /></AuthProvider>);
      await signInAs(googleUser);
      await waitFor(() => expect(screen.getByTestId("out")).toHaveTextContent(`ready|${role}|g1`));
      expect(m.getUserProfile).toHaveBeenCalledWith("g1");
      expect(m.setDoc).not.toHaveBeenCalled();
      expect(m.runTransaction).not.toHaveBeenCalled();
      expect(m.updateDoc).not.toHaveBeenCalled();
    }
  );

  it("reports profile-missing (never a default role) when users/{uid} does not exist", async () => {
    m.getUserProfile.mockResolvedValue(null);
    render(<AuthProvider><Probe /></AuthProvider>);
    await signInAs(googleUser);
    await waitFor(() => expect(screen.getByTestId("out")).toHaveTextContent("profile-missing|none|g1"));
    expect(m.setDoc).not.toHaveBeenCalled();
    expect(m.runTransaction).not.toHaveBeenCalled();
  });

  it("returns to a clean signed-out state", async () => {
    m.getUserProfile.mockResolvedValue({ uid: "g1", role: "student" });
    render(<AuthProvider><Probe /></AuthProvider>);
    await signInAs(googleUser);
    await signInAs(null);
    await waitFor(() => expect(screen.getByTestId("out")).toHaveTextContent("ready|none|anon"));
  });
});
