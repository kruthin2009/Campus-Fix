export * from "../../src/firebase/auth.ts?real";
import type { User } from "firebase/auth";
import { qaRole, users } from "./data";
export function subscribeToAuthChanges(cb: (user: User | null) => void) {
  const role = qaRole();
  const p = users[role];
  // "google-new": a Google-authenticated user with NO users/{uid} profile (onboarding QA).
  const googleNew = { uid: "qa-google-new", email: "new.student@gmail.invalid", displayName: "New Student", providerData: [{ providerId: "google.com" }] } as unknown as User;
  setTimeout(() => cb(role === "google-new" ? googleNew : role === "signed-out" || !p ? null : ({ uid: p.uid, email: p.email } as User)), 30);
  return () => undefined;
}
