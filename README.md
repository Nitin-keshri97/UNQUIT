# UNQUIT

**Fitness apps are designed for the days you feel motivated. UNQUIT is designed for the days you don’t.**

### UNQUIT Companion

Every workout remembered. Every struggle understood. Every comeback celebrated.

From Today, open Companion and try “Bench press 30 kg, cycling for 15 minutes”. Check the extracted names and units, fill in missing sets and reps if known, then confirm. English, Hindi and Hinglish are supported with variable coverage. Browser dictation is optional. Use Diary to correct or delete an entry. Removing a rewarded guided session subtracts its local XP and keeps that day’s reward claimed. Shared contributions remain. Ask about a barrier or open Fitness Time Machine to see comparable daily records. Diary entries contribute to activity without granting mission XP.

For a quick tour, choose **Explore demo** and open Companion. The sample history includes a fictional 20 kg bench press for three sets of ten. Use the example workout, confirm, then discuss visible progress. The demo can call the real Groq service for submitted Companion messages, while its fictional squad and profile stay separate from real activity.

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
| `src/CompanionView.tsx`, `src/DiaryForm.tsx`, `src/Voice.tsx` | Conversation, explicit confirmation, memory controls and browser dictation |
| `src/companion.ts`, `src/diary.ts`, `src/orchestrate.ts` | Comparisons, retrieval, typed proposals, parsing and action validation |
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

Run `node companion-test.cjs` against a local Vite server at http://127.0.0.1:5193/ or set APP_URL to the running app. It uses fictional data, can call Groq, and writes screenshots to the ignored QA folder. The browser suite needs Chrome and a running development server. [Deployment instructions](DEPLOY.md) cover the production preview, live two-session checks and emulator tests.

## Privacy and limits

The browser keeps preferences, private activity logs and personal records. Clearing site data can lose the history and anonymous identity. Squad members see names, preset reactions and contribution dates. Keep invitations private. XP represents participation. Completion and reps are self-reported, and local device time and one identity per person cannot be proven.

Companion sends submitted text and a compact summary to Groq through the server unless local mode is selected. Summary fields include recent message excerpts, activity, preferences, related feedback and confirmed facts. The browser may process voice remotely. The app stores no raw audio. An optional owner-only Firebase snapshot mirrors private records after the new rules are published. This is a single-device write-through copy with no automatic restore. Anyone sharing the same browser profile can access local data.

The structured quick check-in sends a selected concern, preferences and up to seven effort ratings to the server. Groq selects from approved messages and actions. The app validates both, rejects extra fields and keeps exercise selection local. Missing credentials, offline use, rate limits and invalid responses trigger labeled local guidance. Symptom check-ins stay local. The app does not provide medical assessment.

The PWA caches the shell after an online production visit. Live squads and Groq need connectivity. Anonymous identity and personal history do not automatically transfer across devices.

## Credits and submission materials

The supplied design reference and SKG design requirements guided the interface. OpenAI image generation produced the landscape, exercise and island artwork. The logo and avatar use project SVGs. Manrope is distributed via Fontsource under the SIL Open Font License. Icons come from Lucide under its ISC license. Library versions and license metadata are recorded in `package-lock.json`.

[Product note](output/pdf/PRODUCT_DECISIONS.pdf) · [AI usage](AI_USAGE.md) · [Demo script](DEMO_SCRIPT.md) · [Interview notes](INTERVIEW_NOTES.md) · [Checklist](SUBMISSION_CHECKLIST.md)
