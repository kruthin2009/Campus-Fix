# CampusFix — Google Sign-In test report

Date: 2026-12-08 · Base: CampusFix V2.2.0 · Node/Vite/Vitest as pinned in `package-lock.json`.

## Summary
| Check | Result |
|---|---|
| `npm run typecheck` (`tsc -b`) | Pass, 0 errors |
| `npm run build` (secret-name scan + `tsc -b` + `vite build`) | Pass. The >500 kB chunk warning existed before this change |
| `npm test` | **80 / 80 pass** (25 existing + 55 new), 11 files |
| `npm run lint` | 0 errors, 16 warnings. None are in new files; the ones in edited files are the existing react-refresh warnings |
| `npm run check:links`, `npm run check:release` | Pass |
| Responsive layout (headless Chromium, QA harness) | Pass: no horizontal overflow at 1280, 768, 375, 320 px in dark and light; button 48 px tall (52 px on phones) |
| Firestore rules suite (`npm run test:rules`) | **Not run** — see limitations |
| Real Google popup against your Firebase project | **Not run** — see limitations |

## What the automated tests cover
**Google flow (`googleAuthService`, `loginGoogle`, `googleAuthContext`, `studentOnboarding`, `protectedRoute`)**
- Success returns the user; popup closed / cancelled-popup-request / user-cancelled → quiet "cancelled" result, shown as a neutral note, button re-enabled.
- Readable messages for unauthorized domain, popup blocked, network failure, account conflict, credential already in use, provider disabled, unsupported browser, too many requests; unknown codes never leak raw Firebase text.
- Sign-in performs **no** Firestore write. For stored roles `student`, `operations`, `administrator`, `admin`, `administrative` the context keeps the stored role. No profile → `profile-missing`, never a default role.
- Redirects after sign-in: admin/administrative/administrator → `/admin`, operations → `/worker`, student → `/student`; Google user with no profile → `/complete-profile`; email/password user with no profile → existing `/profile-missing`; route guard sends a Google user with no profile to onboarding, not into a portal.
- Onboarding: prefilled name, read-only email, validation before save, payload contains student fields only (no `role`), save errors shown with retry, an existing profile found on the server is loaded instead of showing the form, a failed read shows "Try again" instead of the form, signed-out and password-only users are redirected, switch-account works.
- `completeStudentOnboarding`: writes `role: "student"` with uid/email from the Auth user even if hostile extra fields are passed; **writes nothing and returns `already-exists` when any profile exists**; refuses without a session or email; keys written are checked against the key list parsed from `firestore.rules`.

**Email/password regression**: form still renders with forgot-password and sign-up links; `loginWithEmail` is called with the typed values and Google is not called; errors still display; the existing 25 tests (role guards, complaint form, landing, theme, etc.) still pass.

## Limitations — please read
1. **No live Firebase.** Tests mock the Firebase SDK, so they prove CampusFix's logic, not Google's popup, your authorized domains or your OAuth consent screen. Run the manual checklist below.
2. **Rules tests were added but not executed.** The Firestore emulator needs to download a JAR from `storage.googleapis.com`, which is blocked in the build environment. I added 6 tests to `tests/rules/firestore.rules.test.ts` (new Google user can create only their own student profile; cannot self-create operations/admin; cannot create for another uid; no extra fields; a student cannot rewrite their role; a worker cannot re-create themselves as a student). They type-check apart from an existing `node:fs` typing complaint, but run `npm run test:rules` locally before relying on them. `firestore.rules` itself is unchanged.
3. **Popup flow only.** Browsers/in-app webviews that block popups get a clear message but no redirect fallback.

## Manual test checklist (about 10 minutes, after the Console steps in `GOOGLE_AUTH_SETUP.md`)
1. Signed out, open `/login` on desktop and a phone: "Continue with Google" is visible above "or sign in with email".
2. Click it, then close the popup: grey note "Google sign-in was cancelled…", no red error, button usable again.
3. Sign in with a Google account that has **no** CampusFix profile → lands on `/complete-profile`; fill the form → lands on `/student`. In Firestore, `users/{uid}` has `role: "student"` and your fields.
4. Sign out, sign in with Google again → goes straight to `/student`; the document is unchanged (`updatedAt` not touched).
5. Sign in with Google using an account whose email already belongs to an **administrator** or **worker** (email/password) → with default account linking you reach `/admin` or `/worker` and the role is unchanged.
6. Try `/admin` as the new student → bounced to `/student`.
7. Email/password: sign in with an existing student, worker and administrator → each lands in its portal. Forgot-password and sign-up still work.
8. Open the site from a domain not in Authorized domains → friendly "not authorized" message.

Screenshots from the QA harness are in `docs/qa-screenshots/google-*.webp`.
