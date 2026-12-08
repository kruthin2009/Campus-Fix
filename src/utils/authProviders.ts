/**
 * Pure helpers for reasoning about how a Firebase user signed in.
 *
 * Deliberately free of any `firebase/*` import so route guards and tests can
 * use them without initialising the Firebase SDK. `User` from firebase/auth
 * satisfies `ProviderCarrier` structurally.
 */
export const GOOGLE_PROVIDER_ID = "google.com";

export interface ProviderCarrier {
  providerData?: ReadonlyArray<{ providerId: string }> | null;
}

export function hasGoogleProvider(user: ProviderCarrier | null | undefined): boolean {
  return Boolean(user?.providerData?.some((p) => p.providerId === GOOGLE_PROVIDER_ID));
}

/** Route a signed-in user with no users/{uid} document should be sent to. */
export const STUDENT_ONBOARDING_ROUTE = "/complete-profile";
export const PROFILE_MISSING_ROUTE = "/profile-missing";

/**
 * Google-authenticated users without a profile go through student
 * onboarding. Everyone else keeps the existing "Account Not Set Up" page
 * (e.g. an administrator-provisioned email/password account must be fixed by
 * an administrator, not silently turned into a student).
 */
export function profileMissingRoute(user: ProviderCarrier | null | undefined): string {
  return hasGoogleProvider(user) ? STUDENT_ONBOARDING_ROUTE : PROFILE_MISSING_ROUTE;
}
