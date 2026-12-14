# ProjectMentor AI

A production-grade AI SaaS web application built for final-year CS & engineering capstone students to discover realistic project ideas, inspect 16-section engineering blueprints, track implementation sprints in Firestore, and consult a project-aware AI mentor.

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`, `canvas-confetti`
- **Backend API Proxy:** Server-side `/api/generate-ideas` and `/api/mentor-chat` handlers powered by `@google/genai` (`gemini-2.5-flash`)
- **Auth & Database:** Firebase Authentication (Email/Password + Google OAuth) & Cloud Firestore (`firestore.rules`)

## Setup
1. Copy `.env.example` to `.env` and fill in your credentials:
   - `GEMINI_API_KEY` (server-side only — never exposed to browser bundles)
   - `VITE_FIREBASE_*` keys from your Firebase Web App config
2. Install dependencies and start the development server:
   ```bash
   npm install
   npm run dev
   ```
3. Deploy Firestore Security Rules:
   ```bash
   firebase deploy --only firestore:rules
   ```
