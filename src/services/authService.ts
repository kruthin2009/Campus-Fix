import { FirebaseError } from "firebase/app";
import { runTransaction, serverTimestamp, setDoc } from "firebase/firestore";
import {
  getCurrentUser,
  signInWithGoogle as firebaseSignInWithGoogle,
  signIn as firebaseSignIn,
  signUp as firebaseSignUp,
  signOutUser as firebaseSignOutUser,
  resetPassword as firebaseResetPassword,
} from "../firebase/auth";
import { db, typedDoc } from "../firebase/firestore";
import { toAppError, AppError } from "../utils/errors";
import type { StudentProfile } from "../types/models";
import type { User } from "firebase/auth";

/**
 * Signs in an existing user. Does NOT fetch the Firestore profile — that is
 * the responsibility of the AuthContext listener, which reacts to the auth
 * state change and loads the profile from users/{uid}.
 */
export async function loginWithEmail(
  email: string,
  password: string
): Promise<User> {
  try {
    return await firebaseSignIn(email.trim(), password);
  } catch (error) {
    throw toAppError(error, "Unable to sign in. Please try again.");
  }
}

/** Popup was dismissed by the person; this is not an error worth showing in red. */
const GOOGLE_CANCEL_CODES = new Set([
  "auth/popup-closed-by-user",
  "auth/cancelled-popup-request",
  "auth/user-cancelled",
]);

export type GoogleLoginResult =
  | { status: "signed-in"; user: User }
  | { status: "cancelled" };

/**
 * Signs in (or signs up) with Google via a popup.
 *
 * Like loginWithEmail, this does NOT touch Firestore. The AuthContext
 * listener reacts to the new session, reads users/{uid} and decides between
 * the role portal (profile exists) and student onboarding (no profile).
 * Nothing here can create, change or elevate a profile.
 *
 * Must be called synchronously from a click handler so the popup isn't blocked.
 */
export async function loginWithGoogle(): Promise<GoogleLoginResult> {
  try {
    const user = await firebaseSignInWithGoogle();
    return { status: "signed-in", user };
  } catch (error) {
    if (error instanceof FirebaseError) {
      if (GOOGLE_CANCEL_CODES.has(error.code)) return { status: "cancelled" };
      if (error.code === "auth/operation-not-allowed") {
        throw new AppError(
          "Google sign-in isn't enabled for this Firebase project yet. An administrator must enable it under Authentication → Sign-in method.",
          error.code
        );
      }
      if (error.code === "auth/invalid-credential") {
        throw new AppError(
          "Google couldn't verify this sign-in. Please try again.",
          error.code
        );
      }
    }
    throw toAppError(error, "Unable to sign in with Google. Please try again.");
  }
}

export interface StudentOnboardingInput {
  name: string;
  studentId: string;
  rollNumber: string;
  roomNumber: string;
  className: string;
  semester: string;
  phone?: string;
}

/**
 * Client-side mirror of the limits enforced by firestore.rules for
 * users/{uid} creates, so people see a friendly message instead of a
 * generic permission error. The rules remain the real enforcement.
 */
export function validateStudentOnboarding(input: StudentOnboardingInput): string | null {
  const required: Array<[keyof StudentOnboardingInput, string]> = [
    ["name", "full name"],
    ["studentId", "student ID"],
    ["rollNumber", "roll number"],
    ["roomNumber", "room number"],
    ["className", "class"],
    ["semester", "semester"],
  ];
  for (const [key, label] of required) {
    if (!String(input[key] ?? "").trim()) return `Please enter your ${label}.`;
  }
  if (input.name.trim().length > 100) return "Full name must be 100 characters or fewer.";
  if (input.studentId.trim().length > 40) return "Student ID must be 40 characters or fewer.";
  if (input.rollNumber.trim().length > 40) return "Roll number must be 40 characters or fewer.";
  return null;
}

/**
 * Creates the Firestore profile for the CURRENTLY signed-in Google user.
 *
 * Safety properties:
 *  - role is hard-coded to "student"; there is no way to pass a role in.
 *  - uid and email come from the verified Firebase Auth user, never from form input.
 *  - The existence check and the write happen in ONE transaction, so an
 *    existing profile (any role) is never overwritten, even if the person
 *    opens two tabs or the client's cached state is stale.
 *  - firestore.rules independently only allow a self-created doc with
 *    role == 'student' and a fixed key set, and treat a write to an existing
 *    doc as an update that cannot change role, uid or email.
 *
 * Returns "already-exists" (and writes nothing) if a profile is present.
 */
export async function completeStudentOnboarding(
  input: StudentOnboardingInput
): Promise<"created" | "already-exists"> {
  const problem = validateStudentOnboarding(input);
  if (problem) throw new AppError(problem, "app/invalid-profile");

  const user = getCurrentUser();
  if (!user) {
    throw new AppError("Your session has expired. Please sign in again.", "auth/no-session");
  }
  if (!user.email) {
    throw new AppError(
      "Your Google account didn't share an email address, so CampusFix can't create a profile. Try a different Google account.",
      "app/missing-email"
    );
  }
  const email = user.email;

  try {
    const ref = typedDoc<StudentProfile>("users", user.uid);
    return await runTransaction(db, async (tx) => {
      const existing = await tx.get(ref);
      if (existing.exists()) return "already-exists" as const;

      const profile: StudentProfile = {
        id: user.uid,
        uid: user.uid,
        name: input.name.trim(),
        email,
        role: "student",
        phone: input.phone?.trim() || "",
        isActive: true,
        studentId: input.studentId.trim(),
        rollNumber: input.rollNumber.trim(),
        roomNumber: input.roomNumber.trim(),
        className: input.className.trim(),
        semester: input.semester.trim(),
        createdAt: serverTimestamp() as unknown as StudentProfile["createdAt"],
        updatedAt: serverTimestamp() as unknown as StudentProfile["updatedAt"],
      };
      tx.set(ref, profile);
      return "created" as const;
    });
  } catch (error) {
    throw toAppError(error, "We couldn't save your profile. Please try again.");
  }
}

/**
 * Registers a new STUDENT account. Admin and worker accounts are created
 * explicitly by an administrator through the Administrative Portal (see userService),
 * never through public self-registration — this prevents anyone from
 * signing up and granting themselves elevated access.
 */
export async function registerStudent(input: {
  name: string;
  email: string;
  password: string;
  studentId: string;
  rollNumber: string;
  roomNumber: string;
  className: string;
  semester: string;
  phone?: string;
}): Promise<User> {
  let user: User | null = null;
  try {
    user = await firebaseSignUp(input.email.trim(), input.password);

    const profile: StudentProfile = {
      id: user.uid,
      uid: user.uid,
      name: input.name.trim(),
      email: input.email.trim(),
      role: "student",
      phone: input.phone?.trim() || "",
      isActive: true,
      studentId: input.studentId.trim(),
      rollNumber: input.rollNumber.trim(),
      roomNumber: input.roomNumber.trim(),
      className: input.className.trim(),
      semester: input.semester.trim(),
      // Firestore fills these in via serverTimestamp(); cast to satisfy TS.
      createdAt: serverTimestamp() as unknown as StudentProfile["createdAt"],
      updatedAt: serverTimestamp() as unknown as StudentProfile["updatedAt"],
    };

    await setDoc(typedDoc<StudentProfile>("users", user.uid), profile);
    return user;
  } catch (error) {
    // If the Auth account was created but the Firestore profile write
    // failed, the user would be stuck in a broken state (authenticated with
    // no profile). We surface a clear error rather than pretending it
    // succeeded; the AuthContext already handles "profile missing" safely.
    if (user) {
      throw new AppError(
        "Your account was created, but we couldn't finish setting up your profile. Please contact the administrator.",
        "app/profile-write-failed"
      );
    }
    throw toAppError(error, "Unable to create your account. Please try again.");
  }
}

export async function logout(): Promise<void> {
  try {
    await firebaseSignOutUser();
  } catch (error) {
    throw toAppError(error, "Unable to sign out. Please try again.");
  }
}

export async function sendResetEmail(email: string): Promise<void> {
  try {
    await firebaseResetPassword(email.trim());
  } catch (error) {
    throw toAppError(error, "Unable to send reset email. Please try again.");
  }
}
