import { useState } from "react";
import { History, ArrowUpRight } from "lucide-react";
import { series, fmt } from "./companion";
import { shift, stats, type Session } from "./core";
export function TimeMachine({
  history,
  date,
  challenge,
  selected,
}: {
  selected?: string;
  history: Session[];
  date: string;
  challenge: (name: string) => void;
}) {
  const [span, set] = useState(0),
    [index, pick] = useState(() =>
      Math.max(
        0,
        series(history).findIndex((r) => r.name === selected),
      ),
    );
  const h = history.filter(
    (s) => s.date <= date && (!span || s.date >= shift(date, 1 - span)),
  );
  const { days, seconds, returns } = stats(h),
    rows = series(h),
    r = rows[index] || rows[0],
    first = r?.points[0],
    last = r?.points.at(-1);
  return (
    <article className="machine">
      <div className="row">
        <History className="lime" />
        <h2 className="grow">Fitness Time Machine</h2>
      </div>
      <div className="tabs">
        {[7, 14, 30, 0].map((n) => (
          <button
            key={n}
            aria-pressed={span === n}
            onClick={() => {
              set(n);
              pick(0);
            }}
          >
            {n ? n + "d" : "All time"}
          </button>
        ))}
      </div>
      <small>
        {days.size} active days · {Math.floor(seconds / 60)}m {seconds % 60}s
        logged · {returns} returns
      </small>
      {r && last ? (
        <>
          <select
            aria-label="Compare exercise"
            value={rows.indexOf(r)}
            onChange={(e) => pick(+e.target.value)}
          >
            {rows.map((g, i) => (
              <option key={i} value={i}>
                {g.name} · {g.protocol} · {g.points[0].date}
              </option>
            ))}
          </select>
          {r.points.length > 1 ? (
            <>
              <small>
                {r.name} · {r.protocol}
              </small>
              <div className="compare">
                <div>
                  <small>First</small>
                  {fmt(first.value)} {r.unit}
                </div>
                <ArrowUpRight />
                <div>
                  <small>Latest</small>
                  {fmt(last.value)} {r.unit}
                </div>
              </div>
              <small>
                {first.date} → {last.date} · Best{" "}
                {fmt(Math.max(...r.points.map((p) => p.value)))} {r.unit}
              </small>
              {first.effort && last.effort && first.value === last.value && (
                <small>
                  Session effort · {first.effort} → {last.effort}
                </small>
              )}
              <p>
                Daily best entries with matching details. Recorded effort alone
                cannot establish physical change.
              </p>
            </>
          ) : (
            <p>
              One entry · {fmt(first.value)} {r.unit}. Add another day with the
              same variation and units. For weights, include sets and reps.
            </p>
          )}
          <button className="secondary" onClick={() => challenge(r.name)}>
            Challenge my past self
          </button>
        </>
      ) : (
        <p>
          Record a timed set, reps, distance or load to start comparing your own
          sessions.
        </p>
      )}
    </article>
  );
}
