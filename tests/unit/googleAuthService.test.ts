import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FirebaseError } from "firebase/app";

const m = vi.hoisted(() => ({
  signInWithGoogle: vi.fn(),
  getCurrentUser: vi.fn(),
  runTransaction: vi.fn(),
  txGet: vi.fn(),
  txSet: vi.fn(),
}));

vi.mock("../../src/firebase/auth", () => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
  signOutUser: vi.fn(),
  resetPassword: vi.fn(),
  signInWithGoogle: m.signInWithGoogle,
  getCurrentUser: m.getCurrentUser,
}));
vi.mock("../../src/firebase/firestore", () => ({
  db: { __db: true },
  typedDoc: (path: string, id: string) => ({ path: `${path}/${id}` }),
}));
vi.mock("firebase/firestore", () => ({
  runTransaction: m.runTransaction,
  serverTimestamp: () => "SERVER_TS",
  setDoc: vi.fn(),
}));

import {
  completeStudentOnboarding,
  loginWithGoogle,
  validateStudentOnboarding,
} from "../../src/services/authService";

const authErr = (code: string) => new FirebaseError(code, code);
const input = {
  name: "  Asha Rao ",
  studentId: "S-100",
  rollNumber: "R-7",
  roomNumber: "204",
  className: "B.Tech CSE",
  semester: "3",
  phone: " 99999 ",
};

beforeEach(() => {
  vi.clearAllMocks();
  m.getCurrentUser.mockReturnValue({ uid: "g-uid", email: "asha@gmail.com" });
  // Run the transaction callback against our fake tx.
  m.runTransaction.mockImplementation(async (_db: unknown, fn: (tx: unknown) => Promise<unknown>) =>
    fn({ get: m.txGet, set: m.txSet })
  );
});

describe("loginWithGoogle", () => {
  it("returns the signed-in user", async () => {
    const user = { uid: "u1" };
    m.signInWithGoogle.mockResolvedValue(user);
    await expect(loginWithGoogle()).resolves.toEqual({ status: "signed-in", user });
  });

  it.each(["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"])(
    "treats %s as a quiet cancellation, not an error",
    async (code) => {
      m.signInWithGoogle.mockRejectedValue(authErr(code));
      await expect(loginWithGoogle()).resolves.toEqual({ status: "cancelled" });
    }
  );

  it.each([
    ["auth/unauthorized-domain", /Authorized domains/i],
    ["auth/popup-blocked", /blocked the Google sign-in window/i],
    ["auth/network-request-failed", /network error/i],
    ["auth/account-exists-with-different-credential", /different sign-in method/i],
    ["auth/credential-already-in-use", /already linked/i],
    ["auth/operation-not-allowed", /Google sign-in isn't enabled/i],
    ["auth/operation-not-supported-in-this-environment", /isn't supported in this browser/i],
    ["auth/too-many-requests", /too many attempts/i],
  ])("maps %s to a readable message", async (code, message) => {
    m.signInWithGoogle.mockRejectedValue(authErr(code));
    await expect(loginWithGoogle()).rejects.toMatchObject({ name: "AppError", code, message: expect.stringMatching(message) });
  });

  it("never leaks raw Firebase text for unknown errors", async () => {
    m.signInWithGoogle.mockRejectedValue(authErr("auth/some-new-code"));
    const err = await loginWithGoogle().catch((e) => e);
    expect(err.message).toBe("Unable to sign in with Google. Please try again.");
  });

  it("does not write to Firestore", async () => {
    m.signInWithGoogle.mockResolvedValue({ uid: "u1" });
    await loginWithGoogle();
    expect(m.runTransaction).not.toHaveBeenCalled();
  });
});

describe("completeStudentOnboarding", () => {
  it("creates a student profile with uid/email from the Auth user", async () => {
    m.txGet.mockResolvedValue({ exists: () => false });
    await expect(completeStudentOnboarding(input)).resolves.toBe("created");
    expect(m.txSet).toHaveBeenCalledTimes(1);
    const [ref, data] = m.txSet.mock.calls[0];
    expect(ref).toEqual({ path: "users/g-uid" });
    expect(data).toMatchObject({
      id: "g-uid", uid: "g-uid", email: "asha@gmail.com", role: "student", isActive: true,
      name: "Asha Rao", phone: "99999", studentId: "S-100", rollNumber: "R-7",
      roomNumber: "204", className: "B.Tech CSE", semester: "3",
      createdAt: "SERVER_TS", updatedAt: "SERVER_TS",
    });
  });

  it("can never be talked into another role or uid/email by extra input", async () => {
    m.txGet.mockResolvedValue({ exists: () => false });
    const hostile = { ...input, role: "administrator", uid: "someone-else", email: "boss@campus.edu", isActive: false };
    await completeStudentOnboarding(hostile as unknown as typeof input);
    const data = m.txSet.mock.calls[0][1];
    expect(data.role).toBe("student");
    expect(data.uid).toBe("g-uid");
    expect(data.email).toBe("asha@gmail.com");
    expect(data.isActive).toBe(true);
  });

  it("writes only keys that firestore.rules allow for a self-created profile", async () => {
    m.txGet.mockResolvedValue({ exists: () => false });
    await completeStudentOnboarding(input);
    const written = Object.keys(m.txSet.mock.calls[0][1]);

    const rules = readFileSync("firestore.rules", "utf8");
    const match = rules.match(/request\.resource\.data\.keys\(\)\.hasOnly\(\[([^\]]+)\]\)\s*\n\s*&& request\.resource\.data\.name/);
    expect(match, "users create rule key list not found").toBeTruthy();
    const allowed = match![1].split(",").map((k) => k.trim().replace(/'/g, ""));
    for (const key of written) expect(allowed).toContain(key);
  });

  it("NEVER overwrites an existing profile (any role)", async () => {
    m.txGet.mockResolvedValue({ exists: () => true, data: () => ({ role: "administrator" }) });
    await expect(completeStudentOnboarding(input)).resolves.toBe("already-exists");
    expect(m.txSet).not.toHaveBeenCalled();
  });

  it("requires a signed-in user", async () => {
    m.getCurrentUser.mockReturnValue(null);
    await expect(completeStudentOnboarding(input)).rejects.toMatchObject({ code: "auth/no-session" });
    expect(m.runTransaction).not.toHaveBeenCalled();
  });

  it("requires an email on the Auth user", async () => {
    m.getCurrentUser.mockReturnValue({ uid: "g-uid", email: null });
    await expect(completeStudentOnboarding(input)).rejects.toMatchObject({ code: "app/missing-email" });
  });

  it("rejects invalid input before touching Firestore", async () => {
    await expect(completeStudentOnboarding({ ...input, studentId: " " })).rejects.toMatchObject({ code: "app/invalid-profile" });
    expect(m.runTransaction).not.toHaveBeenCalled();
  });

  it("turns a Firestore permission error into a friendly message", async () => {
    m.txGet.mockResolvedValue({ exists: () => false });
    m.runTransaction.mockRejectedValue(new FirebaseError("permission-denied", "denied"));
    await expect(completeStudentOnboarding(input)).rejects.toMatchObject({ name: "AppError" });
  });
});

describe("validateStudentOnboarding", () => {
  it("mirrors the rule length limits", () => {
    expect(validateStudentOnboarding(input)).toBeNull();
    expect(validateStudentOnboarding({ ...input, name: "x".repeat(101) })).toMatch(/100/);
    expect(validateStudentOnboarding({ ...input, studentId: "x".repeat(41) })).toMatch(/40/);
    expect(validateStudentOnboarding({ ...input, rollNumber: "x".repeat(41) })).toMatch(/40/);
    expect(validateStudentOnboarding({ ...input, className: "" })).toMatch(/class/i);
  });
});
