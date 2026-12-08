import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const auth = vi.hoisted(() => ({ value: { firebaseUser: null as unknown, profile: null as unknown, status: "ready" as string } }));
vi.mock("../../src/context/AuthContext", () => ({ useAuth: () => auth.value }));

import { ProtectedRoute, portalHomeForRole } from "../../src/routes/ProtectedRoute";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>login page</p>} />
        <Route path="/profile-missing" element={<p>profile missing</p>} />
        <Route path="/complete-profile" element={<p>student onboarding</p>} />
        <Route path="/admin" element={<ProtectedRoute allowedRoles={["admin", "administrative", "administrator"]}><p>admin portal</p></ProtectedRoute>} />
        <Route path="/student" element={<ProtectedRoute allowedRoles={["student"]}><p>student portal</p></ProtectedRoute>} />
        <Route path="/worker" element={<ProtectedRoute allowedRoles={["operations"]}><p>worker portal</p></ProtectedRoute>} />
      </Routes>
    </MemoryRouter>
  );
}
const signIn = (role: string) => { auth.value = { firebaseUser: { uid: "u1" }, profile: { uid: "u1", role }, status: "ready" }; };

describe("role guards", () => {
  beforeEach(() => { auth.value = { firebaseUser: null, profile: null, status: "ready" }; });

  it("sends signed-out visitors to sign-in", () => {
    renderAt("/student");
    expect(screen.getByText("login page")).toBeInTheDocument();
  });
  it("bounces a student away from the admin portal to their own", () => {
    signIn("student"); renderAt("/admin");
    expect(screen.getByText("student portal")).toBeInTheDocument();
    expect(screen.queryByText("admin portal")).not.toBeInTheDocument();
  });
  it("bounces a worker away from the student portal", () => {
    signIn("operations"); renderAt("/student");
    expect(screen.getByText("worker portal")).toBeInTheDocument();
  });
  it("bounces an administrator away from the worker portal", () => {
    signIn("administrator"); renderAt("/worker");
    expect(screen.getByText("admin portal")).toBeInTheDocument();
  });
  it("routes signed-in users without a profile to the recovery page", () => {
    auth.value = { firebaseUser: { uid: "u1" }, profile: null, status: "profile-missing" };
    renderAt("/student");
    expect(screen.getByText("profile missing")).toBeInTheDocument();
  });
  it("routes Google users without a profile to student onboarding, never into a portal", () => {
    auth.value = {
      firebaseUser: { uid: "g1", providerData: [{ providerId: "google.com" }] },
      profile: null, status: "profile-missing",
    };
    renderAt("/admin");
    expect(screen.getByText("student onboarding")).toBeInTheDocument();
    expect(screen.queryByText("admin portal")).not.toBeInTheDocument();
  });
  it("maps every role to its portal", () => {
    expect(portalHomeForRole("admin")).toBe("/admin");
    expect(portalHomeForRole("administrative")).toBe("/admin");
    expect(portalHomeForRole("operations")).toBe("/worker");
    expect(portalHomeForRole("student")).toBe("/student");
    expect(portalHomeForRole(undefined)).toBe("/login");
  });
});
