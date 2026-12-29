import { useState, useEffect, useRef, useCallback } from "react";
import { ArrowLeft, Check, Pause, Play, SkipForward } from "lucide-react";
import { day, type Mission, type Activity, type Session } from "./core";
export function Art({ n }: { n: number }) {
  return (
    <div
      aria-hidden
      className="art"
      style={{
        backgroundPosition: (n % 3) * 50 + "% " + Math.floor(n / 3) * 50 + "%",
      }}
    />
  );
}
export function Bar({ value }: { value: number }) {
  return (
    <div className="bar">
      <div style={{ width: value + "%" }} />
    </div>
  );
}
export function Workout({
  plan,
  exit,
  save,
}: {
  plan: Mission;
  exit: () => void;
  save: (s: Omit<Session, "xp" | "returned">) => void;
}) {
  const [id] = useState(() => crypto.randomUUID()),
    [i, index] = useState(-1),
    [rest, setRest] = useState(false),
    [logs, log] = useState<Activity[]>([]),
    [reps, setReps] = useState(""),
    [effort, rate] = useState<Session["effort"]>("Medium");
  const [start, run] = useState(0),
    elapsed = useRef(0),
    [ms, tick] = useState(0);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [i, rest]);
  const step = plan.steps[i],
    limit = (rest ? 15 : step?.seconds || 45) * 1000;
  function restart() {
    elapsed.current = 0;
    tick(0);
    run(performance.now());
  }
  const advance = useCallback(() => {
    index((previous) => previous + 1);
    setRest(false);
    setReps("");
    restart();
  }, []);
  useEffect(() => {
    if (!start || !step) return;
    const timer = setInterval(() => {
      const v = Math.min(limit, elapsed.current + performance.now() - start);
      tick(v);
      if (v >= limit) {
        if (rest) advance();
        else run(0);
      }
    }, 150);
    return () => clearInterval(timer);
  }, [start, step, rest, limit, advance]);
  function next(done: boolean) {
    if (done)
      log([
        ...logs,
        {
          name: step.name,
          seconds: Math.round(
            Math.min(
              limit,
              start ? elapsed.current + performance.now() - start : ms,
            ) / 1000,
          ),
          reps: reps ? Number(reps) : undefined,
        },
      ]);
    if (done && i < plan.steps.length - 1) {
      setRest(true);
      restart();
    } else advance();
  }
  const back = () => {
    if (i < 0 || confirm("Discard this workout?")) exit();
  };
  const header = (
    <div className="row">
      <button aria-label="Exit workout" onClick={back}>
        <ArrowLeft />
      </button>
      <div className="text-center">
        <b>{plan.title}</b>
        <small>
          {i < 0
            ? plan.minutes + " min • Beginner"
            : step
              ? i + 1 + " / " + plan.steps.length + " intervals"
              : "Workout review"}
        </small>
      </div>
      <span className="w-10" />
    </div>
  );
  if (i < 0)
    return (
      <section>
        {header}
        <Art n={plan.steps[0].art} />
        <h2>Mission overview</h2>
        <p>
          Up to 45 seconds per set with 15 seconds to rest. Go at your pace.
          Stop for pain or dizziness.
        </p>
        <article>
          {plan.steps.slice(0, 5).map((e, idx) => (
            <div className="row line" key={idx}>
              <b>{e.name}</b>
              <small>
                {e.reps ? e.reps + " reps" : "45 sec"} · {e.equipment}
              </small>
            </div>
          ))}
        </article>
        <p>{plan.minutes / 5} round(s) • Reps are self-reported.</p>
        <button className="cta" onClick={advance}>
          Start Workout <Play size={18} />
        </button>
      </section>
    );
  if (!step)
    return (
      <section>
        {header}
        <h1>{logs.length ? "How did it feel?" : "No sets logged"}</h1>
        {logs.length ? (
          <>
            <p>
              {logs.length} of {plan.steps.length} sets completed •{" "}
              {Math.round(logs.reduce((n, l) => n + (l.seconds ?? 0), 0))}{" "}
              seconds timed.{" "}
              {logs.length < plan.steps.length &&
                "Partial sessions count toward active days without earning XP."}
            </p>
            <div className="tabs">
              {(["Easy", "Medium", "Hard"] as const).map((e) => (
                <button
                  key={e}
                  aria-pressed={effort === e}
                  onClick={() => rate(e)}
                >
                  {e}
                </button>
              ))}
            </div>
            <button
              className="cta"
              onClick={() =>
                save({
                  id,
                  date: day(),
                  mission: plan.title,
                  activities: logs,
                  plannedSets: plan.steps.length,
                  effort,
                })
              }
            >
              Save Workout
            </button>
          </>
        ) : (
          <button className="cta" onClick={exit}>
            Back to Today
          </button>
        )}
      </section>
    );
  return (
    <section className="guide">
      {header}
      <Bar value={(100 * (i + 1)) / plan.steps.length} />
      <Art n={rest ? plan.steps[i + 1].art : step.art} />
      <div>
        <h2>{rest ? "Rest • Next up" : step.name}</h2>
        <p>
          {rest ? plan.steps[i + 1].name : step.instruction + " " + step.safety}
        </p>
        {!rest && step.easier && <small>Easier option — {step.easier}</small>}
      </div>
      <div
        className="dial"
        style={{
          background:
            "conic-gradient(#b7ff00 " + (ms / limit) * 100 + "%,#283922 0)",
        }}
      >
        <div>
          <small>
            {rest ? "Recover" : step.reps ? step.reps + " reps" : "Time left"}
          </small>
          <h1>0:{String(Math.ceil((limit - ms) / 1000)).padStart(2, "0")}</h1>
          <small>
            Round {Math.floor(i / 5) + 1} of {plan.minutes / 5}
          </small>
        </div>
      </div>
      {!rest && !!step.reps && (
        <input
          inputMode="numeric"
          aria-label="Actual reps"
          type="number"
          min={1}
          max={999}
          placeholder="Actual reps (optional)"
          value={reps}
          onChange={(e) => setReps(e.target.value)}
        />
      )}
      <div className="row">
        <button
          className="secondary"
          disabled={ms >= limit}
          onClick={() => {
            if (start) {
              elapsed.current = Math.min(
                limit,
                elapsed.current + performance.now() - start,
              );
              tick(elapsed.current);
            }
            run(start ? 0 : performance.now());
          }}
        >
          {start ? <Pause /> : <Play />}
          {ms >= limit ? "Finished" : start ? "Pause" : "Resume"}
        </button>
        <button
          className="cta"
          disabled={!rest && !!reps && !/^[1-9]\d{0,2}$/.test(reps)}
          onClick={() => (rest ? advance() : next(true))}
        >
          <Check />
          {rest ? "Next exercise" : "Complete Set"}
        </button>
      </div>
      {!rest && (
        <button onClick={() => next(false)}>
          Skip exercise <SkipForward size={16} />
        </button>
      )}
    </section>
  );
}
