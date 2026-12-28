# UNQUIT interview notes

**What does the app measure?** Actual logged seconds and optional self-reported reps. Active days count unique local dates. Records compare first, best and latest single sets per movement and unit. A rep-based set without a rep count contributes time but does not create a rep record. The 15-day chart accumulates logged workouts, including partial sessions.

**Where does state live?** React and React Router handle screens. `src/main.tsx` saves profile, history and rest dates in local storage. Demo data uses a separate key. The PWA caches assets. Firebase anonymous authentication identifies a browser for squads.

**How is a mission built?** `mission()` in `src/core.ts` filters the catalog by location and recovery needs. It scores activities using a selected program, preferences, goal, energy, recent usage and variety. Five intervals form a round, with up to 45 seconds of activity and 15 seconds of rest. The timer uses monotonic elapsed time and cleans up intervals.

**Where does Groq fit?** `src/CheckIn.tsx` sends bounded choices to `api/coach.ts`. The server calls `openai/gpt-oss-20b` with a seven-second timeout. `src/coach.ts` validates the message index, allowed action and context. Local rules cover failures and symptom check-ins. The trade-off is limited expressiveness for predictable actions.

**How do rewards work?** A session ID guards repeat saves. The first full mission on a local date earns 100 XP regardless of duration. A partial log earns zero and leaves that reward available. The island changes at 0, 300, 700 and 1,400 XP. Missing a planned day triggers a gentle return. Explicit rest days are skipped when checking the gap.

**What synchronizes?** `users/{uid}` points to a squad. `squads/{code}` holds up to five names and reactions. Firestore snapshots update members and events. A transaction pairs `users/{uid}/rewards/{date}` with `squads/{code}/events/{uid}_{date}`. The UI counts events at 100 XP each. Local workout details stay private.

**What can still go wrong?** Rules limit writes by identity and date. They cannot prove physical effort, device timezone or one person per identity. Anonymous access can be lost with browser storage. Per-instance rate limiting cannot enforce a global quota.

**Where would I make a change?** Edit `catalog` for a movement, `thresholds` for stage pacing or `allowed()` and `fallback()` for coaching choices. Keep the UI and server choices consistent. Add a focused regression test, run `npm test`, then check the affected screen. For a reward change, also review the transaction, event-to-XP display and Firestore rules together.
