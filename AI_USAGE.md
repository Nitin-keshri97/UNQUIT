# AI usage | UNQUIT Companion

## What was used

OpenAI Codex supported implementation, debugging, test generation, screenshot inspection and release writing. OpenAI image generation produced the original project’s landscape, exercise and island sheets. The supplied mockup and SKG constraints guided the interface. No synthetic body transformation or fictional user research was used.

The brief asked for a conversational diary in English, Hindi and Hinglish, evidence-based feedback after setbacks, equal daily rewards, private memory and an isolated demo. Engineering choices included keeping the guided catalog closed, separating custom logs from XP, comparing compatible protocols and requiring confirmation for all suggested changes. Review caught a Windows module-name collision and a rest-action persistence issue. The one-page note distinguishes design hypotheses from demonstrated behavior.

## Runtime flow

1. Observe the submitted text. Local symptom and unsafe-request checks take priority. No microphone audio is stored by the app.
2. Retrieve profile fields, a deterministic comparison, a compact activity summary, recent activity, at most four confirmed facts, two recent message excerpts and three related decisions. Do not submit an entire chat. The server sees the current message and bounded context, which can include personal text.
3. The server uses Groq chat completions with `openai/gpt-oss-20b`. The prompt asks for intent, ordered verbatim activity spans, a tentative barrier, a permitted action and a tone. It treats user input as untrusted. The model cannot invoke a database or perform arbitrary operations.
4. Validate JSON on both sides. Only literal source spans pass. Local parsers read units and numbers, while local templates compose supportive replies around measured facts. No model-supplied progress counts are used.
5. Show an editable proposal. Confirmation saves a diary entry or applies an adjustment. Remembering a proposed barrier requires a separate click. Record decisions, completion links and voluntary feedback to guide later suggestions.

The older structured quick check-in remains available and uses the same endpoint with an approved message index and action. Groq credentials stay on the server. Requests are limited per warm instance, bounded, timed out and deduplicated in flight. Manual entry, retrieval, charts and local guidance need no model. Provider failures switch to labeled local processing.

## Limits

Structured outputs reduce the range of possible responses. They cannot guarantee accurate segmentation, slang, dates, units or symptom detection. Check every draft, especially mixed-language speech. Browser speech recognition may use a remote service. Users can disable Groq for Companion, clear chat memory, delete entries and opt in to a private snapshot. The app cannot diagnose, assess form, validate attendance or predict dropout. No claim of retention improvement is made.
