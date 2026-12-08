# CampusFix — Google Sign-In: setup, behaviour and manual steps

Google sign-in was added on top of the existing app (V2.2.0). Email/password
sign-in, sign-up, password reset, the role portals, the Firestore schema and
`firestore.rules` are all unchanged.

## What a Google sign-in does

1. **Login page** → "Continue with Google" opens a Firebase popup (`signInWithPopup`,
   `GoogleAuthProvider`, `prompt=select_account`, default `profile` + `email` scopes only).
2. The existing `AuthContext` listener fires, exactly as for email/password, and reads
   `users/{uid}`.
3. **Profile exists** → redirect by the **stored** role: `admin | administrative | administrator → /admin`,
   `operations → /worker`, `student → /student`. Nothing is written to Firestore.
4. **No profile** → `/complete-profile` (student onboarding). The form collects name, student ID,
   roll number, room, class, semester and optional phone. The email comes from the Google account
   (read-only).
5. Submitting creates `users/{uid}` with `role: "student"` inside a **transaction that first checks the
   document does not exist**. An existing profile is never overwritten.

Administrator and worker access is never granted by Google sign-in. Those profiles are still
created only by an administrator (Administrative Portal).

### Decisions worth knowing
- **Only Google users go to onboarding.** An email/password user with no profile still sees the existing
  "Account Not Set Up" page (contact the administrator). This avoids an administrator-provisioned
  account being silently turned into a student.
- **A failed profile read never offers onboarding.** The onboarding page re-reads `users/{uid}` first;
  if that read fails it shows "Try again", not the form.
- **Popup, not redirect.** If a browser blocks popups, the person sees "Allow pop-ups for this site".
  In-app browsers (some social apps) may not support popups; the message tells them to open Chrome/Safari/Edge
  or use email and password.
- `isActive` is not checked at login (same as the existing email/password flow). Unchanged.

## Manual Firebase / Google Cloud configuration (cannot be done from code)

| # | Where | What | Status |
|---|---|---|---|
| 1 | Firebase Console → Authentication → Sign-in method | Google provider **enabled**, with a project support email | You said this is done |
| 2 | Authentication → Settings → **Authorized domains** | Add every domain the app is served from: your production Vercel domain, any custom domain, and `localhost` for development. **Wildcards are not supported**, so each Vercel preview domain you want to test on must be added individually. Without it, people see "This website is not authorized…" (`auth/unauthorized-domain`) | **Required** |
| 3 | Authentication → Settings → **User account linking** | Keep the default **"Link accounts that use the same email address"**. If set to "Create multiple accounts for each identity provider", a person who already has an email/password account would get a second, profile-less identity when using Google and be sent to onboarding | **Check** |
| 4 | Google Cloud Console → APIs & Services → OAuth consent screen (same project) | Set app name/support email. If the publishing status is **Testing**, only listed test users can sign in with Google; switch to **In production** for the whole campus | **Check** |
| 5 | Firestore | **No rules change.** Make sure the current `firestore.rules` from this repo is deployed (`firebase deploy --only firestore:rules`) | Already your current rules |

No new environment variables. `.env.example` is unchanged and nothing secret is added to the repo.

## Local run
```bash
npm ci
cp .env.example .env.local   # fill in your Firebase web config as before
npm run dev                  # http://localhost:5173 — localhost must be an authorized domain
```

## Checks
```bash
npm run typecheck   # tsc -b
npm test            # 80 unit/component tests
npm run lint
npm run build
npm run test:rules  # Firestore rules suite (needs the emulator; see test report)
```

## Troubleshooting
| Message shown | Cause | Fix |
|---|---|---|
| "This website is not authorized in Firebase Authentication…" | Domain missing from Authorized domains | Step 2 |
| "Google sign-in isn't enabled for this Firebase project yet…" | Provider disabled | Step 1 |
| "Your browser blocked the Google sign-in window…" | Popup blocker | Allow pop-ups for the site |
| "Google sign-in was cancelled." (neutral note, not red) | Person closed the popup | None |
| "An account with this email already exists using a different sign-in method…" | Only appears when Firebase refuses to link | Check step 3; sign in with email/password |
| Signed in with Google but sent to "Complete your student profile" and they already have an account | Duplicate identity (step 3) or different Google email than the account | Check step 3 |
