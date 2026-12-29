import { TimeMachine } from "./TimeMachine";
import { useState } from "react";
import {
  Check,
  ChartNoAxesColumnIncreasing,
  Clock3,
  Target,
  Zap,
  Share2,
} from "lucide-react";
import { stats, week, shift, type Session } from "./core";
export function Week({ date, days }: { date: string; days: Set<string> }) {
  return (
    <div className="week">
      {week(date).map((d, i) => (
        <div key={d}>
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}
          <i
            aria-label={days.has(d) ? "Active" : "No workout"}
            className={days.has(d) ? "yes" : d === date ? "now" : ""}
          >
            {days.has(d) ? <Check size={18} /> : "◦"}
          </i>
        </div>
      ))}
    </div>
  );
}
export function time(s: number) {
  return s < 60 ? s + " sec" : Math.floor(s / 60) + " min";
}
export function Stats({ history }: { history: Session[] }) {
  const { days, seconds, records } = stats(history);
  return (
    <div className="stats">
      <article>
        <Zap />
        {days.size}
        <small>Active Days</small>
      </article>
      <article>
        <Clock3 />
        {time(seconds)}
        <small>Total Time</small>
      </article>
      <article>
        <ChartNoAxesColumnIncreasing />
        {records.length}
        <small>Records</small>
      </article>
    </div>
  );
}
function Chart({ date, history }: { date: string; history: Session[] }) {
  const dates = Array.from({ length: 15 }, (_, i) => shift(date, i - 14));
  let n = 0;
  const points = dates.map(
    (d) => (n += history.filter((s) => s.date === d).length),
  );
  const xy = points.map((v, i) => [
    5 + i * 20,
    108 - (v / Math.max(1, n)) * 98,
  ]);
  return (
    <article>
      <h3>Your Fitness Journey</h3>
      <small>{n} workouts in the last 15 days • cumulative</small>
      {n ? (
        <>
          <svg
            className="w-full"
            viewBox="0 0 290 120"
            role="img"
            aria-label={points.join(", ") + " cumulative workouts"}
          >
            <defs>
              <linearGradient id="area" x2="0" y2="1">
                <stop stopColor="#b7ff00" stopOpacity=".35" />
                <stop offset="1" stopColor="#b7ff00" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon
              points={"5,115 " + xy.join(" ") + " 285,115"}
              fill="url(#area)"
            />
            <polyline
              points={xy.join(" ")}
              fill="none"
              stroke="#b7ff00"
              strokeWidth="2"
            />
            {xy.map(
              ([x, y], i) =>
                points[i] !== points[i - 1] && (
                  <circle key={x} cx={x} cy={y} r="4" fill="#b7ff00" />
                ),
            )}
          </svg>
          <div className="row">
            <small>14 days ago</small>
            <small>Today</small>
          </div>
        </>
      ) : (
        <p>Complete a mission to start your chart.</p>
      )}
    </article>
  );
}
async function share(h: Session[], demo: boolean) {
  const { days, seconds } = stats(h);
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 620;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#050706";
  ctx.fillRect(0, 0, 960, 620);
  ctx.fillStyle = "#b7ff00";
  ctx.font = "bold 48px Manrope Variable, sans-serif";
  ctx.fillText("UNQUIT.  /  " + (demo ? "DEMO WEEK" : "THIS WEEK"), 60, 100);
  ctx.font = "bold 90px Manrope Variable, sans-serif";
  ctx.fillText(
    days.size + (days.size === 1 ? " active day" : " active days"),
    60,
    290,
  );
  ctx.fillStyle = "#F4F7F2";
  ctx.font = "bold 45px Manrope Variable, sans-serif";
  ctx.fillText(
    h.length +
      (h.length === 1 ? " workout   •   " : " workouts   •   ") +
      time(seconds) +
      " logged",
    60,
    390,
    840,
  );
  ctx.font = "32px Manrope Variable, sans-serif";
  ctx.fillText("Every small effort matters.", 60, 540);
  const file = new File(
    [await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!)))],
    "unquit.png",
    { type: "image/png" },
  );
  if (navigator.share && navigator.canShare?.({ files: [file] }))
    try {
      return await navigator.share({ files: [file] });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
export function Progress({
  companion,
  date,
  history,
  page,
  demo,
}: {
  date: string;
  history: Session[];
  companion: (name?: string) => void;
  page: number;
  demo: boolean;
}) {
  const [tab, set] = useState(page);
  const { records, days, returns } = stats(history),
    improved = records.find((r) => r.last > r.first);
  const weekly = history.filter((s) => week(date).includes(s.date));
  return (
    <>
      <h1>Your Progress</h1>
      <div className="tabs">
        {["Overview", "Records", "History"].map((v, i) => (
          <button key={v} aria-pressed={tab === i} onClick={() => set(i)}>
            {v}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          <Chart date={date} history={history} />
          <Stats history={history} />
          <TimeMachine history={history} date={date} challenge={companion} />
          <button className="secondary" onClick={() => companion()}>
            Review with Companion
          </button>
          <article className="flex gap-3">
            <Target className="lime" />
            <div>
              <h3>{improved ? "Invisible Progress" : "Small wins count"}</h3>
              <p>
                {improved
                  ? improved.name +
                    " went from " +
                    improved.first +
                    " to " +
                    improved.last +
                    " " +
                    improved.unit +
                    "."
                  : "Repeat a set to compare your reps or time, even before you see physical changes."}
              </p>
            </div>
          </article>
          <article>
            <h3>This week • {weekly.length} workouts</h3>
            <p>
              {
                history.filter(
                  (s) =>
                    !s.diary &&
                    (s.plannedSets === undefined ||
                      s.plannedSets === s.activities.length),
                ).length
              }{" "}
              missions completed overall
            </p>
            <Week date={date} days={days} />
            <button className="secondary" onClick={() => share(weekly, demo)}>
              <Share2 /> Share weekly card
            </button>
          </article>
        </>
      )}
      {tab === 1 && (
        <>
          <small>Best single sets • Self-reported reps or timed seconds</small>
          {records.map((r) => (
            <article key={r.name}>
              <h3>{r.name}</h3>Best {r.best} {r.unit} ·{" "}
              {r.count > 1
                ? "First " + r.first + " → Latest " + r.last
                : "One entry"}
            </article>
          ))}
          {!records.length && (
            <p>No records yet. Log a timed set or enter your reps.</p>
          )}
        </>
      )}
      {tab >= 2 && (
        <>
          <button className="secondary" onClick={() => set(tab === 3 ? 2 : 3)}>
            {tab === 3 ? "All workouts" : "Comebacks • " + returns}
          </button>
          {history
            .filter((s) => tab === 2 || s.returned)
            .reverse()
            .map((s) => (
              <article key={s.id}>
                <small>
                  {s.date} • {s.effort || "Unrated"} • +{s.xp} XP
                </small>
                <h3>{s.mission}</h3>
                {s.activities.map((a, i) => (
                  <p key={i}>
                    {a.name} ·{" "}
                    {a.seconds === null
                      ? "Duration unreported"
                      : a.seconds + "s"}{" "}
                    {a.reps ? "· " + a.reps + " reported reps" : ""}
                  </p>
                ))}
              </article>
            ))}
          {!(tab === 3 ? returns : history.length) && <p>No entries yet.</p>}
        </>
      )}
    </>
  );
}
