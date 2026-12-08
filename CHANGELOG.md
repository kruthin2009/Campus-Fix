# CampusFix — Changelog

## Unreleased — Google sign-in

Adds "Continue with Google" to the existing app. Email/password is unchanged. `firestore.rules`, `storage.rules`,
`.env.example`, `src/firebase/config.ts` and the Firestore schema are unchanged. See `GOOGLE_AUTH_SETUP.md` and
`GOOGLE_AUTH_TEST_REPORT.md`.

| File | Change |
|---|---|
| `src/firebase/auth.ts` | `createGoogleProvider()` and `signInWithGoogle()` (popup, `select_account`) |
| `src/services/authService.ts` | `loginWithGoogle()` (cancel handled quietly, readable errors), `validateStudentOnboarding()`, `completeStudentOnboarding()` (student-only, transactional, never overwrites) |
| `src/context/AuthContext.tsx` | Adds `signInWithGoogle` and `completeStudentProfile`; profile loading is unchanged |
| `src/utils/errors.ts` | Messages for popup blocked/closed, account conflicts, unsupported browsers; unauthorized-domain text no longer Vercel-only |
| `src/utils/authProviders.ts` (new) | Pure helpers (`hasGoogleProvider`, `profileMissingRoute`) |
| `src/components/common/GoogleButton.tsx` (new) | Branded, accessible, responsive button |
| `src/pages/auth/LoginPage.tsx` | Google button + "or sign in with email" divider; email form untouched |
| `src/pages/auth/StudentOnboardingPage.tsx` (new), `src/App.tsx` | `/complete-profile` route |
| `src/pages/auth/ProfileMissingPage.tsx`, `src/routes/ProtectedRoute.tsx` | Google users without a profile go to onboarding; others keep the existing page |
| `src/design/campusfix-theme.css` | Google button, divider, read-only input styles |
| `tests/unit/*` (4 new files, 1 extended), `tests/rules/firestore.rules.test.ts` (extended), `qa-harness/mocks/firebase__auth.ts` | Tests and a `google-new` QA role |

## V2.2.0 — Black & warm-yellow redesign (2026-12-07)

This is a redesign on top of the existing V2.1 codebase. **Nothing was rebuilt from scratch.**
I did not change the Firebase configuration, Authentication, Firestore schema/collections, Storage paths, security rules, roles, routes or service-layer workflows.

Unchanged (byte-identical to V2.1): `firestore.rules`, `storage.rules`, `firestore.indexes.json`, `src/firebase/*`, every file in `src/services/*`, `src/App.tsx` (all routes), `src/routes/ProtectedRoute.tsx`, `src/types/models.ts`, `.env.example`.

### Design system
| File | Change | Why |
|---|---|---|
| `src/design/campusfix-theme.css` (new) | A final style layer, loaded after the legacy `styles.css`. It sets dark/light tokens, typography, buttons, forms, status-coloured badges, tables, toasts, the portal chrome (sidebar, drawer, top bar, mobile tabs) and the auth screens. | Re-themes the whole app without editing the 4,300-line legacy sheet that the admin and worker screens depend on. |
| `src/design/landing.css` (new) | Styles for the public landing page. | The landing page was rebuilt (see below). |
| `src/design/student.css` (new) | Styles for the student portal: step indicator, tower cards, form, priority control, photo picker, filters, progress track. | Student portal UX. |
| `src/main.tsx` | Imports self-hosted fonts (Archivo, Instrument Sans, JetBrains Mono via @fontsource) and the three new layers. | Typography. No runtime font CDN. |
| `src/context/ThemeContext.tsx` | Dark is now the default. A saved choice still wins. `theme-color` values updated. | The brief asks for dark as the premium default. |
| `index.html` | A small inline script applies the saved theme before first paint. `theme-color` updated. | Prevents a light/dark flash on load. |
| `src/components/common/ThemeToggle.tsx` | A single switch (`role="switch"`, `aria-checked`) with a visible "Dark"/"Light" label. It has a compact mode for portals. | One clear, accessible theme control. |
| `src/components/common/Icon.tsx` (new) | A small SVG line-icon set. | Replaces emoji icons in navigation. |

### Public landing (`src/pages/PublicHomePage.tsx`)
- Rebuilt the page around the LOCK IN reference. It has **no intro gate and no Enter button**.
- The navbar has a desktop section-link bar with a scroll-spy active state, and a mobile bottom tab bar (Home, Platform, How it works, Team). The ⋯ menu holds Portals, the Policy centre, sign-up/sign-out and Install. Every link points to a section that exists, and a test checks this.
- Hero: a large CAMPUS/FIX wordmark with a staggered letter reveal (about 1 s, and it does not block interaction). There is a single-turn dial motif on desktop.
- Signature: the full handwritten word "CampusFix" (`src/components/landing/Signature.tsx` and `signaturePaths.ts`). Each glyph is drawn as a pen stroke in sequence when the section scrolls into view, then the ink fills and a restrained warm glow builds and settles. Nothing slides or loops horizontally. The glyph outlines come from the OFL-licensed *Mrs Saint Delafield* font and are converted to SVG paths, so no script webfont is loaded.
- Campus photographs: the three supplied images, each labelled **"Illustrative scene"** so they are not taken for real campus incidents.
- Team: the four supplied portraits, re-encoded to WebP only, with no retouching, resizing of faces or synthesis. They appear in order: Kruthin Kumar, Aniket, Paruchuri Yeshaswini, Om Prakash. The crop is consistent, with a dark neutral frame and a very low-opacity soft key light overlay.
- Kept from V2.1: auth-aware "Sign in"/"Open my workspace" links, sign-out, Install App and the policy links.
- `prefers-reduced-motion` turns off every animation and shows the finished state.

### Portals
- `src/components/layout/PortalLayout.tsx`: same props and behaviour, plus:
  - SVG icons.
  - Accessible drawer (`aria-expanded`/`aria-controls`, Escape to close, close button).
  - Compact theme switch.
  - Identity shown on desktop only.
  - Optional `mobileTabs` bottom bar.
  - Exports `APP_VERSION`.
- `AdminPortalLayout.tsx`, `WorkerPortalLayout.tsx`, `StudentPortalLayout.tsx`: emoji icons replaced with SVG icons. The routes are unchanged.
- `NotificationBell.tsx`: SVG bell, `aria-expanded`, `type="button"`. On phones the panel is full width. The logic is unchanged.

### Student portal (functionality kept, usability improved)
- **Select tower** (`TowerSelectPage.tsx`):
  - Personal greeting and a three-step indicator.
  - A live summary of the student's own complaints (open, resolved, total). It uses the existing `subscribeToStudentReports` query.
  - Clearer tower cards.
- **Raise complaint** (`RaiseComplaintPage.tsx`, `complaintValidation.ts`): grouped fieldsets, field-level errors with `aria-invalid`/`aria-describedby`, and focus moves to the first invalid field. It adds:
  - character counters
  - a segmented priority control (radios)
  - a photo picker with preview, remove and client-side type/size checks that mirror `storage.rules`

  The honeypot, timing guard, duplicate check and `submitReport` payload are unchanged. A test asserts the exact payload.
  - **Bug fix:** the duplicate-complaint warning showed a literal `\n` instead of line breaks (`.join("\\n")`).
  - **Behaviour change:** the category is no longer pre-selected to the first department. The student must choose one. Titles under 4 characters and descriptions under 10 are now rejected client-side.
- **My complaints**: status filter chips with counts, a compact progress track on each card and clearer metadata.
- **Complaint detail**: a progress track (Submitted → Assigned → In progress → Completed → Closed, or Rejected) and descriptive image alt text. "Back" now always goes to My complaints, which is safe after a deep-link refresh. The review and reopen flows are unchanged.
- **Confirmation**: the "Track this complaint" button now opens that complaint.

### Auth screens
- Login, sign-up, forgot password and profile-missing now:
  - use a `<main>` landmark
  - have a home link
  - use the new theme switch
  - show the sign-in form first on phones
  - use the shared version label

  Auth logic is unchanged.

### Tooling
- `package.json`: version 2.2.0. New scripts: `typecheck`, `test`, `test:watch`, `test:rules`, `qa:harness`. New dev dependencies: vitest, Testing Library, jsdom, @firebase/rules-unit-testing. New dependencies: three @fontsource variable fonts.
- `npm audit fix` (non-breaking) updated transitive packages in the lockfile. Firebase stays at 12.19.0.
- Tests: 25 unit/component tests (`tests/unit`) and a Firestore security-rules suite (`tests/rules`, emulator required).
- `firebase.json`: added an `emulators` block (local only). Hosting, Firestore and Storage settings are unchanged.
- CI (`.github/workflows/campusfix-ci.yml`): added lint and test steps, plus a non-blocking emulator rules job.
- `qa-harness/`: a QA-only Vite config that serves the real app with Firebase-facing service calls swapped for labelled **demo data**. It is never part of `npm run build`.
- `scripts/release-check.mjs`: now expects version 2.2.0. `VERSION.txt` is 2.2.0. The `public/sw.js` cache name was bumped so installed PWAs drop old cached assets.
