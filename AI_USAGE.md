# AI usage in UNQUIT

## Development

OpenAI Codex helped implement and review the React application, write tests, compare browser screenshots with the supplied UI reference, diagnose failures and prepare release materials. OpenAI image generation produced the hiker landscape, exercise illustrations and four island stages. The interface uses functional components and local assets.

The main development requests were to preserve the SKG visual system, make small recorded improvements visible, adapt a short mission without prescribing extreme exercise, keep sample data separate, and test failure cases before release. The final provider request specified Groq and a verified model.

The project brief supplied the product direction, approved mockup, reward policy and safety boundaries. During review, screenshots exposed workout header cropping, artwork bleed and navigation overlap. The implementation adjusted layout and art crops. Browser checks also exposed invitation handling issues. Firestore emulator tests caught a rules compilation error. These were implementation and QA decisions, not findings from user research.

## Runtime

The browser sends a structured check-in to `/api/coach`. Inputs are a selected concern, goal, preferences, available time, obstacle and up to seven recent effort ratings. Names, raw reps and squad details stay out of the request.

The Vercel function calls Groq's OpenAI-compatible chat completions endpoint with `openai/gpt-oss-20b`. A live request returned HTTP 200 and a validated response during development. The server holds `GROQ_API_KEY`. Only an approved message index and an allowed action can reach the interface. Zod rejects unexpected fields, including exercise IDs. The local engine chooses actual exercises.

For example, a time constraint can offer a five-minute plan. After a hard effort, a difficulty check-in offers rest. Symptom concerns stay local. The app labels local guidance when offline, in demo mode, or when the provider times out, rate-limits or returns invalid output.

## Limits

The model selects from a small set of choices. It cannot observe form, diagnose conditions or verify a workout. Automated tests establish behavior for tested inputs. No retention study, user interviews or clinical validation are claimed.
