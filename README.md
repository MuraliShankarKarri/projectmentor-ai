# ProjectMentor AI

A production-grade AI SaaS web application built for final-year CS & engineering capstone students to discover realistic project ideas, inspect 16-section engineering blueprints, track implementation sprints in Firestore, and consult a project-aware AI mentor.

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`, `canvas-confetti`
- **Backend API Proxy:** Server-side `/api/generate-ideas` and `/api/mentor-chat` handlers powered by `@google/genai` (`gemini-2.5-flash`)
- **Auth & Database:** Firebase Authentication (Email/Password + Google OAuth) & Cloud Firestore (`firestore.rules`)

## Firebase setup

The app ships with the full Firebase integration. It stays in a graceful read-only demo mode until real credentials exist: with no `VITE_FIREBASE_*` values, the auth modal explains that keys are missing instead of failing, and blueprint browsing still works.

1. **Create a Firebase project** at <https://console.firebase.google.com> (any name; Google Analytics is optional).
2. **Add a Web App** to the project (Project settings → Your apps → `</>`), then copy the config values it shows into your environment variables (see the table below).
3. **Enable Authentication** (Build → Authentication → Get started):
   - Sign-in method → **Email/Password** → Enable.
   - Sign-in method → **Google** → Enable, and set the project support email.
   - Authentication → Settings → **Authorized domains** must include `projectmentor-ai-delta.vercel.app` and `localhost`.
4. **Create Firestore** (Build → Firestore Database → Create database), choose a region, and start in **production mode**.
5. **Deploy the security rules** from `firestore.rules`:
   - Console route: Firestore Database → Rules → paste the contents of `firestore.rules` → Publish.
   - CLI route: `firebase deploy --only firestore:rules` (requires `firebase-tools` and `firebase use <project-id>`).
   - The app reads and writes only under `users/{uid}` and its `projects` / `chatSessions` subcollections. With default (unpublished) rules, every write is denied, so this step is required for saving to work.
6. **Password reset emails** are sent by Firebase from Authentication → Templates → Password reset. Make sure the template has a sender address; custom SMTP is optional.

## Environment variables

Copy `.env.example` to `.env` for local development. Never commit real values.

| Variable | Where to find it in Firebase Console | Needed for |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | Project settings → General → Your apps → Web app → `apiKey` | Auth + Firestore |
| `VITE_FIREBASE_AUTH_DOMAIN` | Same config → `authDomain` (`<project-id>.firebaseapp.com`) | Auth |
| `VITE_FIREBASE_PROJECT_ID` | Same config → `projectId` | Auth + Firestore |
| `VITE_FIREBASE_STORAGE_BUCKET` | Same config → `storageBucket` (`<project-id>.appspot.com` or `.firebasestorage.app`) | Config completeness |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Same config → `messagingSenderId` | Config completeness |
| `VITE_FIREBASE_APP_ID` | Same config → `appId` | Auth + Firestore |
| `GEMINI_API_KEY` | <https://aistudio.google.com/apikey> (server-side only, never `VITE_`-prefixed) | AI ideas + mentor chat |

`VITE_*` values are compiled into the browser bundle by Vite. That is expected for Firebase web config (they are public identifiers, protected by the security rules). The Gemini key is read only by the serverless functions and must never be given a `VITE_` prefix.

### Adding the values on Vercel

Vercel dashboard → project `projectmentor-ai` → **Settings → Environment Variables** → add each name above with its value, applied to **Production** (and Preview/Development if you want them there) → **Save** → redeploy (Deployments → latest → ⋯ → Redeploy) so the new values are baked into the build.

## Local development

```bash
npm install
cp .env.example .env   # then fill in the values
npm run dev
```

Checks used in CI/verification:

```bash
npx tsc --noEmit
npm run build
```

## Data model

All user data lives under the signed-in user's own document. The security rules in `firestore.rules` enforce ownership on every path.

| Path | Purpose | Key fields |
| --- | --- | --- |
| `users/{uid}` | Student profile + account identity | `uid`, `email`, `displayName`, `photoURL`, `name`, `degree`, `branch`, `skills`, `interests`, `preferredTechnologies`, `experienceLevel`, `availableDuration`, `preferredDifficulty`, `createdAt`, `updatedAt` |
| `users/{uid}/projects/{projectId}` | Saved capstone blueprint and its tracking state | `id`, `title`, `status`, `description`, blueprint sections (`features`, `developmentRoadmap`, `modules`, ...), `completedTasks`, `progressPercent`, `savedAt`, `createdAt`, `updatedAt` |
| `users/{uid}/chatSessions/{projectId}` | AI mentor conversation per project | `chatId`, `projectId`, `projectTitle`, `messages[]`, `createdAt`, `updatedAt` |

Progress tracking (`completedTasks`, `progressPercent`) is stored on the project document rather than in a separate `user_progress` collection: the dashboard, the blueprint checklist and the AI mentor all read it from there, so a second collection would duplicate the same state and risk drift.

Projects are written with `setDoc` keyed by the project id, so re-saving updates the existing document instead of creating a duplicate.

## Deployment (Vercel)

- `vercel.json` sets the Vite framework and rewrites every non-`/api/` path to `index.html` so the single-page app resolves on refresh.
- `api/*.ts` are picked up as Vercel serverless functions.
- Pushing to `main` triggers a production deployment.

## This project's live setup

- **Firebase project:** ProjectMentor AI, project ID `projectmentor-ai-b14cd`, on the free Spark plan (no billing enabled).
- **Web app:** `ProjectMentor Web`, App ID `1:846365183593:web:2df41158a6166cb2049cf8`.
- **Authentication:** Email/Password and Google enabled. Support email is the project owner's address.
- **Authorised domains:** `projectmentor-ai-delta.vercel.app`, `localhost`, `projectmentor-ai-b14cd.firebaseapp.com`, `projectmentor-ai-b14cd.web.app`.
- **Cloud Firestore:** default database, Standard edition, location `asia-south1` (Mumbai). The location is permanent once set.
- **Security rules:** the ruleset in `firestore.rules` is published to that database (deployed with `firebase deploy --only firestore:rules`).
- **Production URL:** <https://projectmentor-ai-delta.vercel.app>
- **Environment variables:** the six `VITE_FIREBASE_*` values are set in the Vercel project for the Production environment, typed as **Config** rather than Secret (Vercel refuses a `VITE_`-prefixed key typed as Secret). They are baked in at build time, so a redeploy is required after changing them.

## Verified so far

- `npx tsc --noEmit` and `npm run build` pass.
- The Firebase project, auth providers, authorised domain, Firestore database and published security rules all exist and were confirmed in the Firebase console.
- End-to-end auth and Firestore behaviour is verified against the production deployment separately; see the deployment notes for the exact checks that were run and their results.
