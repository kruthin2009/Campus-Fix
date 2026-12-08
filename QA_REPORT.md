# CampusFix V2.2.0 — Build & QA report

Date: 2026-12-07. Node 22.23, npm 10.9, Chrome (headless, via Playwright 1.63).

> **No live Firebase project was available.** No sign-in, Firestore write or Storage upload was tested against real Firebase. The results below come from the build, from automated tests with mocked services, and from browser tests against a demo-data harness. They do **not** confirm live behaviour.

## 1. Commands

| Command | Result |
|---|---|
| `npm ci` (clean, from lockfile) | ✅ exit 0 |
| `npm run typecheck` (`tsc -b`) | ✅ 0 errors |
| `npm run lint` (oxlint) | ✅ 0 errors, 16 warnings. All are pre-existing in admin/context files (baseline V2.1 had 17). No new warnings. |
| `npm test` (vitest) | ✅ 7 files, **25/25 tests passed** |
| `npm run build` (secret scan + tsc + vite) | ✅ "Secret-name scan passed", build succeeded. ⚠ Vite warns that the JS chunk is over 500 kB (1.06 MB, 310 kB gzip). This was already the case in V2.1 (1.03 MB). |
| `npm run check:links` | ✅ Internal route check passed |
| `npm run check:release` | ✅ passed |
| `npm run test:rules` (Firestore emulator) | ❌ **Not run.** The emulator JAR download from `storage.googleapis.com` is blocked in this build environment. The suite is written (17 cases) and wired into CI as a non-blocking job. Run it locally: see SETUP_AND_KNOWN_ISSUES.md. |
| `npm audit --omit=dev` | ⚠ 4 high, all in `@grpc/grpc-js` pulled in by `firebase`. It is a Node/server transport and the browser bundle does not use it. The only "fix" downgrades Firebase to 9.x, so I did not apply it. |

## 2. Automated tests (`tests/unit`)

| Area | What is verified |
|---|---|
| Role guards | Signed-out → /login. Student opening /admin → /student. Worker opening /student → /worker. Admin opening /worker → /admin. Missing profile → /profile-missing. Every role maps to its portal. |
| Complaint form | Field errors appear and nothing is submitted when the form is incomplete. A valid form calls `submitReport` with the **exact existing payload** (student, tower, room, department, title, description, priority, photo) and goes to the confirmation page. The bot timing guard still blocks instant submits. The duplicate warning now has real line breaks. |
| Validation | Required fields. Room ≤ 40 characters (as in `firestore.rules`). Photo type and size (as in `storage.rules`). |
| My complaints | Lists the student's reports with the correct status badges, filters work, and the detail links are correct. |
| Progress track | Accessible name for each status. Rejected is shown as a terminal state. |
| Theme | Dark by default. Toggling persists to `localStorage` and `data-theme`. A saved Light choice is restored. |
| Landing | No intro gate or Enter button. Every nav link points to an existing section (desktop and mobile). Team order and portrait alt text are correct. The signature has all 9 glyphs and is labelled. The 3 photos are captioned "Illustrative scene". Signed-out CTAs go to /login. |

## 3. Browser QA (Chrome headless)

**Coverage.** 13 screens × 7 widths (320, 360, 375, 390, 430, 768, 1280) × 2 themes = **182 page loads**. The screens are the landing page, sign-in, sign-up, the student pages (report, form, list, detail, rejected detail, confirmation, announcements), the worker dashboard, the admin dashboard and the policy centre. The portals were served by `qa-harness` with demo data.

- **Horizontal overflow:** none at any width in either theme.
- **Clipped or overlapping navigation:**
  - The top bar fits at 320 px (the wordmark is hidden at 380 px and below).
  - The mobile tab bars respect `safe-area-inset-bottom`.
  - Page content and the cookie banner are padded so the bar never covers them.
- **Tap targets:** portal and landing controls are ≥ 40 px. Inline auth/policy links were raised to 40 px after the first pass.
- **Accessibility (axe-core, WCAG 2 A/AA plus best practice, after animations settle):**
  - Landing, worker and student pages show **0 violations** in both themes.
  - Earlier findings were fixed: light-theme contrast on the version chip and the worker workflow numbers, and missing `<main>` on the auth pages.
  - A contrast flag on the hero stage labels came from the fade-in animation. It is gone once the animation completes.
- **Keyboard and interaction** (scripted at 360 px):
  - Skip link is the first Tab stop.
  - The ⋯ menu opens and closes, and the tab bar active state follows section navigation.
  - The theme toggle persists into the portal.
  - Tower → form: an empty submit shows 3 field errors and focuses the first. Photo preview and remove work. A valid submit reaches the confirmation page with the correct payload.
  - "Track this complaint" opens the detail page. The drawer opens and Escape closes it. Portal tabs navigate. A deep-link reload works.
  - Sign-out goes to /login, and /student then redirects to /login.
- **Console errors:**
  - None on the landing page, auth screens or student pages.
  - Admin and worker pages log "could not reach Firestore". This is expected: the harness only mocks student services and points Firebase at a placeholder project.
- **Reduced motion:** CSS disables every landing animation and shows the final state: letters, reveals, dial, signature drawn and glow. This was checked in the stylesheet and the landing tests run under jsdom. It was **not** checked visually with the OS setting.

Screenshots: `docs/qa-screenshots/`.

## 4. Not tested (needs a real Firebase project)
1. Real student sign-in and sign-up through Firebase Auth.
2. A real complaint write to Firestore, including the photo upload to Storage under `reports/{uid}/`.
3. Admin assignment (`assignReportTeamAndWorker`) and the worker progress/completion writes against live rules.
4. Firestore and Storage security rules under the emulator. The test suite is provided but has not been executed.
5. Notifications delivery, the install prompt on real iOS/Android devices, and Safari/Firefox rendering.
6. Admin and worker pages with real data. They were only visually checked for chrome, theme and overflow with empty or error states.

I did not modify the security rules in any way.
