import { useState } from "react";
import {
  actions,
  concerns,
  messages,
  fallback,
  validate,
  type Advice,
} from "./coach";
import type { Data } from "./core";
const cache = new Map<string, { value: Advice; until: number }>();
let retryAt = 0;
export function CheckIn({
  data,
  apply,
  demo,
}: {
  data: Data;
  apply: (a: string) => void;
  demo: boolean;
}) {
  const [result, set] = useState<Advice>(),
    [busy, wait] = useState(false),
    [ai, label] = useState(false);
  const { goal, minutes, obstacle, likes } = data.profile!;
  async function choose(reason: (typeof concerns)[number]) {
    const x = {
        reason,
        goal,
        minutes,
        obstacle,
        likes,
        recent: data.history
          .slice(-7)
          .flatMap((s) => (s.effort ? [s.effort] : [])),
      },
      body = JSON.stringify(x);
    wait(true);
    label(false);
    try {
      if (demo || !navigator.onLine || reason === concerns[6]) throw Error();
      const hit = cache.get(body);
      let value = hit && hit.until > Date.now() ? hit.value : undefined;
      if (!value) {
        if (Date.now() < retryAt) throw Error();
        const response = await fetch("/api/coach", {
          method: "POST",
          body,
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8500),
        });
        if (!response.ok) {
          retryAt = Date.now() + (response.status === 429 ? 60000 : 10000);
          throw Error();
        }
        value = validate(x, await response.json());
        if (cache.size >= 32) cache.clear();
        cache.set(body, { value, until: Date.now() + 300000 });
      }
      set(value);
      label(true);
    } catch {
      set(fallback(x));
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <h1>UNQUIT AI</h1>
      {result ? (
        <>
          <span className="badge">
            {ai ? "Groq • AI-selected guidance" : "Local • Rule-based guidance"}
          </span>
          <article>
            <h2>{messages[result.message]}</h2>
            <p>{actions[result.action][1]}</p>
          </article>
          <button className="cta" onClick={() => apply(result.action)}>
            {actions[result.action][0]}
          </button>
          <button onClick={() => set(undefined)}>Check in again</button>
        </>
      ) : busy ? (
        <p role="status">Reviewing your check-in…</p>
      ) : (
        <>
          <p>What’s on your mind?</p>
          <div className="choices">
            {concerns.map((r) => (
              <button key={r} onClick={() => choose(r)}>
                {r}
              </button>
            ))}
          </div>
          <small>
            When connected, Groq can use this choice, your preferences and
            recent effort ratings. Your name stays private.
          </small>
        </>
      )}
    </>
  );
}
