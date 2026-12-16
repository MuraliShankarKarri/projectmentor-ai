# ProjectMentor AI — Production-Readiness & Security Audit Report

**Repository:** `https://github.com/MuraliShankarKarri/projectmentor-ai`  
**Live Production URL:** `https://projectmentor-ai-delta.vercel.app/`  
**Audit Branch:** `audit/production-readiness` (branched from `main` at `5fbf7c5`; `main` untouched)  
**Audit Date:** 2026-12-16  

---

## 1. Executive Summary

A comprehensive production-readiness and security audit was completed on **ProjectMentor AI** across the frontend, Vercel Serverless APIs, Cloud Firestore Security Rules, Firebase Authentication integration, dependency tree, accessibility, responsiveness, SEO, and CI/CD pipeline.

During the audit and follow-up security verification:
1. **Resolved all 13 npm vulnerabilities (`0` vulnerabilities remaining)** — traced the 4 `high`-severity production advisories (`firebase@11.10.0` → `@firebase/firestore@4.8.0` → `@grpc/grpc-js@1.9.16`) and patched `@grpc/grpc-js` to `1.14.7` via non-breaking `package.json` `overrides`, plus `npm audit fix` for the 9 low/moderate devDependency advisories.
2. **Caught and fixed a critical `firestore.rules` runtime bug using the Firebase Emulator Suite** — writing a full 27-field `ProjectIdea` document exceeded Firestore's 1,000-expression evaluation limit (`PERMISSION_DENIED: maximum of 1000 expressions to evaluate has been reached`). Optimizing `firestore.rules` with direct field checks and a strict 33-key `hasOnly` allowlist kept full validation while passing all Emulator Suite rules tests (`3/3` passed).
3. **Hardened API endpoints & client sanitization** — added `256 KB` payload limits (`413`), schema/length validation (`400`), per-IP rate limiting (`429` + `Retry-After`) preferring Vercel's `x-real-ip`/`x-vercel-forwarded-for`, `45s`/`60s` timeouts, prompt-injection delimiters, sanitized errors, and alphanumeric/hyphen/underscore project ID sanitization against Firestore path traversal.
4. **Improved Auth, Performance, WCAG 2.2 AA Accessibility & SEO** — added password reset (`sendPasswordResetEmail`), URL route persistence + session isolation on UID change, code splitting (`−68.7%` initial JS bundle), security headers in `vercel.json`, `robots.txt`/`sitemap.xml`/`favicon.svg`/Open Graph metadata, and fixed all ESLint/Axe-core violations (`0` errors).

### Overall Production-Readiness Score: **93 / 100**

| Category | Weight | Score | Calculation Rationale |
| --- | :---: | :---: | --- |
| Code Quality & Type Safety | 20 | **19** | `tsc --noEmit` (0 errors), ESLint + React 19 hooks + `jsx-a11y` (0 errors/warnings), 15/15 unit/component tests passing; −1 for in-memory rate limit store vs distributed Redis. |
| Security & Firestore Rules | 25 | **25** | `0` npm vulnerabilities (`--omit=dev` and full), `0` client secret leaks, `0` secrets in Git, live Firestore Emulator Suite (`3/3` suites passed), CSP + HTTP security headers, API validation/rate-limit/timeout/ID hardening. |
| Functional & E2E Reliability | 20 | **16** | 6/6 Playwright E2E flows passed locally; −4 because live Firebase Auth (Google OAuth/Email signup/reset), live Firestore cloud CRUD, and live production Gemini calls require manual verification with live credentials. |
| Performance & Bundle Efficiency | 15 | **13** | Entry JS cut **68.7%** (`869.00 kB` → `272.32 kB`; `84.42 kB` gzip) via `React.lazy` & `manualChunks`; `506 ms` DOMContentLoaded on preview; −2 because Lighthouse/PageSpeed Insights was not installed locally. |
| Accessibility (WCAG 2.2 AA) | 10 | **10** | `0` violations across Home, Generator, and Blueprint views via `@axe-core/playwright` (`wcag2a/2aa/21a/21aa/22aa`), contrast fixed, `Escape` & ARIA progressbar added. |
| Responsiveness, SEO & CI/CD | 10 | **10** | `0 px` horizontal overflow across `320px`–`1920px`, mobile nav verified, `robots.txt`/`sitemap.xml`/`favicon.svg`/OG tags added, GitHub Actions CI configured. *(Merge to `main` pending user approval.)* |
| **Total** | **100** | **93** | **Ready for production deployment once `audit/production-readiness` is merged to `main`, `firestore.rules` is deployed, and live Firebase/Lighthouse smoke checks pass.** |

---

## 2. Dependency Vulnerability Investigation & Resolution

### Dependency Chain Identified
`projectmentor-ai@1.0.0` → `firebase@11.10.0` *(direct)* → `@firebase/firestore@4.8.0` *(indirect)* → `@grpc/grpc-js@1.9.16` *(transitive; flagged via `@firebase/firestore` and `@firebase/firestore-compat`)*

### Advisories Found (`npm audit --omit=dev`)
- **GHSA-m9gg-hp2v-232j** *(High, CVSS 7.4, CWE-295)*: `@grpc/grpc-js < 1.13.6` — `getAuthContext` can return unauthorized certificates in certain configurations.
- **GHSA-f596-whhp-79r4** *(Low, CVSS 3.7, CWE-550)*: `@grpc/grpc-js < 1.13.6` — server error messages exposed in status messages.
- **DevDependency Advisories (9 low/moderate):** `eslint`, `@eslint/plugin-kit`, `typescript-eslint`, `@typescript-eslint/*`, `minimatch`.

### Non-Breaking Fix Implemented
- `npm audit` suggested upgrading `firebase` from `11.10.0` to `13.5.1` (`isSemVerMajor: true`, 2 major versions).
- To fix the vulnerability **without introducing breaking changes**, added `"overrides": { "@grpc/grpc-js": "^1.14.7" }` in [package.json](file:///C:/Users/scs98/.gemini/antigravity/scratch/projectmentor-ai/package.json) (same `1.x` major API, matching `@firebase/firestore@4.21.0`'s own dependency) and ran `npm audit fix` for devDependencies.
- **Post-fix verification:**
  - `npm ls @grpc/grpc-js`: `@grpc/grpc-js@1.14.7`
  - `npm audit --omit=dev`: **`found 0 vulnerabilities`**
  - `npm audit`: **`found 0 vulnerabilities`**

---

## 3. Firebase Security Rules & Emulator Suite Verification

- **Files Added/Modified:** [firestore.rules](file:///C:/Users/scs98/.gemini/antigravity/scratch/projectmentor-ai/firestore.rules), [firebase.json](file:///C:/Users/scs98/.gemini/antigravity/scratch/projectmentor-ai/firebase.json), [vitest.rules.config.ts](file:///C:/Users/scs98/.gemini/antigravity/scratch/projectmentor-ai/vitest.rules.config.ts), [tests/rules/firestore.rules.test.ts](file:///C:/Users/scs98/.gemini/antigravity/scratch/projectmentor-ai/tests/rules/firestore.rules.test.ts).
- **Critical Bug Caught & Fixed:** Initial Emulator Suite execution (`cloud-firestore-emulator-v1.22.0.jar`) failed on full 27-field `ProjectIdea` writes with `Unable to evaluate the expression as the maximum of 1000 expressions to evaluate has been reached`. Optimized `firestore.rules` via `firestore-rules-author` (replacing 18 multi-branch `isValidFlexibleField` calls and regex timestamp checks with direct typed schema validation + 33-key `hasOnly` allowlist).
- **Emulator Execution Results (`npx firebase-tools emulators:exec --only firestore "npm run test:rules"`):**
  - `denies all unauthenticated reads and writes`: **Pass**
  - `allows owner profile CRUD and blocks cross-user access & privilege escalation`: **Pass**
  - `enforces project ownership, validation, and immutable fields`: **Pass** (`3/3` passed)

---

## 4. Firebase Authentication, Google OAuth & Gemini API Review

- **Firebase Auth & OAuth (`src/lib/firebase.ts`, `src/context/AuthContext.tsx`, `src/components/AuthModal.tsx`):**
  - Uses Firebase Web SDK v11 (`Email/Password`, `GoogleAuthProvider` with `prompt: 'select_account'`, `sendPasswordResetEmail`).
  - Client-side validation runs before Firebase calls; Firebase error codes are mapped to user-friendly messages without leaking stack traces.
  - Protected `/dashboard` route redirects unauthenticated users; account switch/sign-out clears `generatedIdeas`, `activeProject`, and `sessionStorage`.
- **Firestore Service (`src/services/firestoreService.ts` & `src/services/geminiClient.ts`):**
  - `sanitizeProjectIdea` now strips non-`[a-zA-Z0-9_-]` characters from `project.id` to prevent Firestore path-traversal (`../`) or invalid multi-segment document references.
- **Gemini API & Serverless Functions (`server/geminiHandlers.ts`, `api/generate-ideas.ts`, `api/mentor-chat.ts`):**
  - `GEMINI_API_KEY` read strictly server-side (`process.env.GEMINI_API_KEY`); `Select-String` on `dist/assets/*.js` confirmed `0` occurrences.
  - Added `256 KB` body cap (`413`), malformed JSON handling (`400`), input length/array validation (`400`), `45s` Gemini timeout (`504`), prompt delimiter isolation, sanitized `502`/`500` errors, and per-IP sliding-window rate limiting (`429` + `Retry-After`) preferring `x-real-ip` / `x-vercel-forwarded-for`.

---

## 5. Complete Executed Test & Build Results

| Check / Suite | Command | Result | Status |
| --- | --- | --- | :---: |
| TypeScript strict check | `npx.cmd tsc --noEmit` | `0` errors | **Pass** |
| ESLint (TS + React 19 + JSX A11y) | `npm.cmd run lint` | `0` errors, `0` warnings | **Pass** |
| Unit & Component Tests | `npm.cmd test` | `3` files, `15/15` tests passed | **Pass** |
| Firestore Rules Emulator Tests | `firebase-tools emulators:exec --only firestore "npm.cmd run test:rules"` | `1` file, `3/3` test suites passed | **Pass** |
| Playwright E2E + Axe WCAG 2.2 AA + 7 Viewports | `npm.cmd run test:e2e` | `6/6` tests passed (`0` Axe violations, `0 px` overflow `320px`–`1920px`) | **Pass** |
| Production Build | `npm.cmd run build` | Passed (`2.56s`); entry chunk `272.32 kB` (`84.42 kB` gzip) | **Pass** |
| Secret Scan (`dist/assets/*.js` & Git) | `Select-String` + `git log` | `0` client key leaks; `0` secrets in Git history | **Pass** |
| Dependency Security Audit | `npm.cmd audit --omit=dev` & `npm.cmd audit` | **`found 0 vulnerabilities`** | **Pass** |

---

## 6. Remaining Manual Verification Steps (After Approval & Merge)

1. Merge `audit/production-readiness` into `main` and deploy to Vercel.
2. Deploy updated `firestore.rules` to your live Firebase project (`firebase deploy --only firestore:rules`).
3. Confirm all 7 environment variables are configured in Vercel (`GEMINI_API_KEY` + 6 `VITE_FIREBASE_*` vars) and `projectmentor-ai-delta.vercel.app` is in **Firebase Console → Authentication → Authorized domains**.
4. Manually verify live Email Signup, Login, Password Reset email, Google OAuth popup, Firestore save/reload/delete, and live Gemini generation/mentor chat using a test account.
5. Run **Google PageSpeed Insights / Lighthouse** on `https://projectmentor-ai-delta.vercel.app/` and verify live `vercel.json` security headers and `/robots.txt` + `/sitemap.xml`.
