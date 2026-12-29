# UNQUIT Companion | Interview guide

**Why this feature?** A beginner can see a repeatable task change before seeing a physical change. The hypothesis is that this helps people return after a setback. No user retention experiment has been run.

**How does one message become a record?** The React view assembles bounded context from local state. Groq classifies intent and selects source spans through `api/coach.ts`. `src/orchestrate.ts` validates the strict JSON contract and literal substrings. `src/diary.ts` extracts known metrics. The editable draft is transient. Only Confirm workout invokes `saveDiary` in `src/companion.ts`. Manual entry uses the same path. The offline parser is intentionally conservative.

**Where is memory?** A browser profile holds structured sessions, onboarding choices, confirmed facts, turns, intervention outcomes and optional feedback. Summaries are recomputed from records. Demo data uses a separate storage key. Optional Firestore replication writes a bounded, owner-only JSON snapshot. The device is authoritative. It never pulls a stale remote snapshot over a deletion. No account linking, automatic cloud recovery or multi-device private merge is provided.

**How are recommendations controlled?** Explicit signals such as a recent gap, repeated hard ratings or a reported time constraint select from allowed actions. There is no risk score. Suggestions can be dismissed or declined. A confirmed change is associated with an intervention. A full adjusted guided completion can close that loop. Explicit feedback is separate from completion. Local safety responses take priority. No background notifications.

**How are results computed?** Unique local dates are active days. Sum only reported seconds. The chart counts workout logs. Time Machine groups normalized names by category, protocol and unit, then compares daily best entries. Compare loaded exercises only with matching recorded sets and reps. Converted pounds and miles use kg and km. Unknown units stay isolated. Differences in unrecorded equipment or form cannot be detected.

**How does the mission work?** `src/core.ts` filters location, recovery and program constraints and scores the 17 reviewed movements against preferences and recent usage. Five intervals form a round. A monotonic clock handles pause and resume. The latest activity date and explicit rest dates determine whether a return qualifies.

**How are rewards protected?** Only a full eligible guided plan earns 100 XP per local day. Session IDs, diary fingerprints and claimed dates prevent duplicate credit. Island thresholds are 0, 300, 700 and 1,400 XP. Anonymous Firebase members can react and share invitations. A transaction pairs a private per-date lock with an immutable squad event. Realtime listeners count events. Clients cannot set a squad XP total under the supplied rules. Actual exercise and device timezone remain self-reported.

**Where to change behavior?** Edit catalog and thresholds in core, normalization in diary, context and comparison grouping in companion, and contracts in orchestrate. Add targeted Vitest cases before changing an alias or unit. Run both browser scripts and the rules emulator suite after modifying persistence. Provider selection and keys belong in server settings.
