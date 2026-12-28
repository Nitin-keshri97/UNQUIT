# UNQUIT

**See your progress before you see your transformation.**

UNQUIT is a mobile-first fitness app for beginners who may lose motivation before physical changes are visible. It shows what a person has actually logged, from an extra repetition to a return after time away. Visible changes vary between individuals.

**Live demo** — [Public URL pending verification]  
**Source** — [Nitin-keshri97/UNQUIT](https://github.com/Nitin-keshri97/UNQUIT)

## What to try

1. Pick a goal, location, favorite activities and a daily time budget. Today builds a mission from 17 reviewed movements. Lower your energy setting to try a gentler plan.
2. Follow the timer, rest between sets and optionally record reps. Open **Invisible Progress** to compare sets, review active days and share a weekly summary.
3. Grow a four-stage island alone or with an invite-only squad of up to five. A completed five-minute mission earns the same daily reward as a longer one. A missed day keeps the island intact.
4. Open **UNQUIT AI** for a structured check-in. **Explore demo** uses separate, labeled sample history and simulated squad activity.

## Architecture

React, TypeScript, React Router and Vite power the interface. Tailwind CSS, Manrope, Lucide and Motion provide styling and interaction. The desktop view keeps the 430 px mobile shell.

| Boundary | Responsibility |
| --- | --- |
| `src/core.ts` | Catalog, mission selection, local dates, records, rewards and world stages |
| `src/main.tsx`, `Workout.tsx`, `Progress.tsx` | UI, local storage, timed sets and achievement export |
| `src/cloud.ts`, `social.ts`, `firestore.rules` | Firebase anonymous sign-in, Firestore listeners, membership and atomic reward events |
| `api/coach.ts`, `src/coach.ts` | Vercel function, Groq chat completions, Zod validation and deterministic fallback |

## Run locally

Use Node 24.x (24.12 or newer in that major) and npm. From the repository root run

```sh
npm ci
npm run dev
```

Open the printed URL. No visible registration or installation is required. Solo mode and local guidance work without credentials. To enable live services, copy `.env.example` to `.env.local`, set the values below and restart Vite.

| Variable | Scope and value |
| --- | --- |
| `VITE_FIREBASE_PROJECT_ID` | Public web config, `unquit-d8894` |
| `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_API_KEY` | Public values from the same Firebase web app |
| `GROQ_API_KEY` | Private server environment only. Never prefix with VITE_ |
| `GROQ_MODEL` | Server setting, `openai/gpt-oss-20b` |

Enable anonymous authentication and Firestore in the existing Firebase project. Publish the reviewed rules before public use. Follow [deployment instructions](DEPLOY.md) to import the root into Vercel, configure the environment and verify direct routes and the API.

## Check the release

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run browser
```

The browser suite needs Chrome and a running development server. [Deployment instructions](DEPLOY.md) cover the production preview, live two-session checks and emulator tests.

## Privacy and limits

The browser keeps preferences, private activity logs and personal records. Clearing site data can lose the history and anonymous identity. Squad members see names, preset reactions and contribution dates. Keep invitations private. XP represents participation. Completion and reps are self-reported, and local device time and one identity per person cannot be proven.

The coach sends a selected concern, preferences and up to seven effort ratings to the server. Groq selects from approved messages and actions. The app validates both, rejects extra fields and keeps exercise selection local. Missing credentials, offline use, rate limits and invalid responses trigger labeled local guidance. Symptom check-ins stay local. The app does not provide medical assessment.

The PWA caches the shell after an online production visit. Live squads and Groq need connectivity. Anonymous identity and personal history do not automatically transfer across devices.

## Credits and submission materials

The supplied design reference and SKG design requirements guided the interface. OpenAI image generation produced the landscape, exercise and island artwork. The logo and avatar use project SVGs. Manrope is distributed via Fontsource under the SIL Open Font License. Icons come from Lucide under its ISC license. Library versions and license metadata are recorded in `package-lock.json`.

[Product note](output/pdf/PRODUCT_DECISIONS.pdf) · [AI usage](AI_USAGE.md) · [Demo script](DEMO_SCRIPT.md) · [Interview notes](INTERVIEW_NOTES.md) · [Checklist](SUBMISSION_CHECKLIST.md)
