# CampusFix V2.2.0 — Local setup & known issues

## Run locally
```bash
# Node 20+ (CI uses 22)
npm ci
cp .env.example .env.local        # fill in your Firebase web-app config (never commit it)
npm run dev                       # http://localhost:5173
```

### Verify before deploying
```bash
npm run typecheck && npm run lint && npm test && npm run build && npm run check:links
npm run preview                   # serve the production build locally
```

### Firestore security-rules tests (emulator)
These need Java 11+. The first run downloads the emulator.
```bash
npm run test:rules
```
This runs `firebase emulators:exec --only firestore` with `vitest.rules.config.ts`. It covers:
- student create/read ownership
- no self-assignment
- field limits
- worker update scope
- admin assignment
- review-only student updates
- timeline update permissions
- role-escalation attempts

**This suite has not been executed yet** (see QA_REPORT.md). If a case fails, check the test before you touch any rule. Rules must not be weakened to make it pass.

### Screen-test the portals without Firebase (demo data)
```bash
npm run qa:harness                # http://localhost:5199
# in the browser console:
localStorage.setItem("qa-role", "student")   # or "operations", "admin", "signed-out"
```
This serves the real app with the student-facing Firebase calls replaced by **clearly fake demo records** (`qa-harness/mocks/data.ts`). It is for layout and flow checks only. It is never built or deployed.

## Live acceptance checklist (do this on a staging Firebase project)
1. Create a student account → sign in → you land on /student.
2. Report an issue with a photo → check `reports/{id}` in the console (status `submitted`) and the file under `reports/{uid}/`.
3. The complaint appears in My complaints as "Submitted".
4. As an admin, assign a team and worker → the student detail page shows "Assigned".
5. As the worker, start the work, post progress, then mark it completed → the student sees In progress → Completed.
6. As the student, leave a review. Then close and reopen through the admin flow.
7. Try /admin as a student and /student as a worker → you are redirected to your own portal.

## Known issues / limitations
- **Live Firebase flows are unverified** in this release (no credentials or emulator were available). Run the checklist above before production.
- **Bundle size:** the main JS chunk is about 1.06 MB (310 kB gzip), as it was in V2.1. Lazy-loading the admin and worker portals with `React.lazy` is the recommended next step. I left it out to keep the routing untouched.
- **Legacy stylesheet:** `src/styles.css` (about 4,300 lines of stacked `!important` patches) is kept so admin and worker screens keep their layouts. The new look comes from later layers in `src/design/`. A future clean-up should consolidate it.
- **Admin and worker pages** were re-themed through the shared tokens and chrome, but their internal layouts were not redesigned. They still contain some emoji in headings and buttons.
- **Campus photographs** are the three supplied images. They look AI-generated, so they are captioned "Illustrative scene". Replace them with real, licensed campus photos when available.
- **npm audit:** 4 high-severity advisories in `@grpc/grpc-js` (via `firebase`). It is a server-side transport that browsers do not use. The suggested fix downgrades Firebase and was not applied.
- **Lint:** 16 pre-existing warnings (`set-state-in-effect`, `only-export-components`) in files outside the redesign.
- **Client validation is now stricter:** the category must be chosen, the title needs at least 4 characters and the description at least 10. Server rules are unchanged.
- The **unslop** design skill named in the brief was not available in this environment. The redesign follows the brief directly: restrained palette, no neon or glow loops, editorial type.

## Fonts & licences
Archivo, Instrument Sans, JetBrains Mono and Mrs Saint Delafield (signature outlines) are all under the SIL Open Font License 1.1. They are self-hosted via @fontsource, and the signature is converted to SVG paths.
