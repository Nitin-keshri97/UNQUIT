import {
  catalog,
  day,
  shift,
  stats,
  comeback,
  type Data,
  type Session,
} from "./core";
import {
  detail,
  emptyMemory,
  fingerprint,
  memory,
  normalize,
  signal,
  type Action,
  type Barrier,
  type Diary,
  type Turn,
} from "./diary";
export function remember(d: Data) {
  return d.memory ?? emptyMemory();
}
export function persistTurn(d: Data, t: Turn) {
  const m = remember(d);
  return { ...d, memory: memory.parse({ ...m, turns: [...m.turns, t] }) };
}
export function revise(d: Data, id: string, patch: Partial<Turn>) {
  const m = remember(d);
  const rest =
    patch.decision === "accepted" &&
    m.turns.some((t) => t.id === id && t.action === "rest");
  return {
    ...d,
    rests: rest ? [...new Set([...d.rests, day()])] : d.rests,
    memory: memory.parse({
      ...m,
      turns: m.turns.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      active: patch.decision === "accepted" ? id : m.active,
    }),
  };
}
export function rebuild(d: Data, history: Session[]) {
  const sorted = history.slice().sort((a, b) => a.date.localeCompare(b.date));
  return {
    ...d,
    history: sorted.map((s, i) => ({
      ...s,
      returned: comeback({ ...d, history: sorted.slice(0, i) }, s.date),
    })),
  };
}
export function saveDiary(
  d: Data,
  record: Diary,
  date: string,
  effort: Session["effort"],
  id = crypto.randomUUID() as string,
) {
  const old = d.history.find((s) => s.id === id);
  if (
    (old && !old.diary) ||
    date > day() ||
    !/^\d{4}-\d\d-\d\d$/.test(date) ||
    shift(date, 0) !== date
  )
    throw Error("Choose a valid workout date.");
  const diary = detail.parse({
    ...record,
    items: record.items.map((a) => ({
      ...a,
      original: a.original || a.name,
      normalized: normalize(a.name),
      unit: a.weight ? a.unit : null,
      distanceUnit: a.distance ? a.distanceUnit : null,
    })),
  });
  if (
    d.history.some(
      (s) =>
        s.id !== id &&
        s.date === date &&
        s.diary &&
        fingerprint(s.diary) === fingerprint(diary),
    )
  )
    throw Error("This workout is already in your diary.");
  const now = new Date().toISOString();
  const session: Session = {
    id,
    userId: old?.userId || d.owner || "local",
    timezone: old?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
    created: old?.created || now,
    updated: now,
    diary,
    mission: diary.items.map((x) => x.name).join(" · "),
    activities: diary.items.map((a) => ({
      name: a.name,
      seconds: a.duration,
      reps: a.reps ?? undefined,
    })),
    date,
    effort,
    xp: 0,
    returned: false,
  };
  return rebuild({ ...d, rests: d.rests.filter((r) => r !== date) }, [
    ...d.history.filter((s) => s.id !== id),
    session,
  ]);
}
export function removeWorkout(d: Data, s: Session) {
  const m = remember(d);
  return rebuild(
    {
      ...d,
      claimed: s.xp ? [...new Set([...(d.claimed ?? []), s.date])] : d.claimed,
      memory: { ...m, turns: m.turns.filter((t) => t.completed !== s.id) },
    },
    d.history.filter((x) => x.id !== s.id),
  );
}
export type Series = {
  name: string;
  protocol: string;
  unit: string;
  points: { date: string; value: number; effort: Session["effort"] }[];
};
export function series(h: Session[]) {
  const groups = new Map<string, Series>();
  for (const s of h)
    for (const [i, a] of s.activities.entries()) {
      const x = s.diary?.items[i],
        weight = x?.weight,
        dist = x?.distance;
      const unit = weight
        ? x.unit
          ? "kg"
          : "load (unit missing)"
        : dist
          ? x.distanceUnit
            ? "km"
            : "distance (unit missing)"
          : a.reps
            ? "reps"
            : "sec";
      const value = weight
        ? weight * (x.unit === "lb" ? 0.45359237 : 1)
        : dist
          ? dist *
            (x.distanceUnit === "mi"
              ? 1.609344
              : x.distanceUnit === "m"
                ? 0.001
                : 1)
          : (a.reps ?? a.seconds);
      if (
        !value ||
        (!x && !a.reps && catalog.find((e) => e.name === a.name)?.reps)
      )
        continue;
      const protocol = x
        ? [
            x.category,
            x.sets ? x.sets + " sets" : "",
            weight && x.reps ? x.reps + " reps" : "",
            dist && x.duration ? x.duration + " sec" : "",
          ]
            .filter(Boolean)
            .join(" · ")
        : "Guided set";
      const key = JSON.stringify([
        normalize(a.name),
        protocol,
        unit,
        unit.includes("missing") || (weight && (!x.sets || !x.reps))
          ? s.id
          : "",
      ]);
      const g: Series = groups.get(key) ?? {
        name: a.name,
        protocol,
        unit,
        points: [],
      };
      const prev = g.points.at(-1);
      if (prev?.date === s.date) {
        if (value > prev.value) {
          prev.value = value;
          prev.effort = s.effort;
        }
      } else g.points.push({ date: s.date, value, effort: s.effort });
      groups.set(key, g);
    }
  return [...groups.values()].sort(
    (a, b) =>
      Number(b.points.length > 1) - Number(a.points.length > 1) ||
      b.points.at(-1)!.date.localeCompare(a.points.at(-1)!.date),
  );
}
export const fmt = (n: number) => Number(n.toFixed(3));
export function insight(d: Data, q = "") {
  const rows = series(d.history),
    matched = rows.filter((r) => normalize(q).includes(normalize(r.name)));
  const group = (matched.length ? matched : rows).find(
    (r) => r.points.length > 1,
  );
  if (!group) return "";
  return (
    group.name +
    " · " +
    fmt(group.points[0].value) +
    " → " +
    fmt(group.points.at(-1)!.value) +
    " " +
    group.unit +
    " (" +
    group.protocol +
    ")"
  );
}
export function detect(d: Data, date: string) {
  const m = remember(d),
    last = d.history.at(-1),
    three = d.history.slice(-3);
  if (d.rests.includes(date)) return "A rest day is part of your plan.";
  if (comeback(d, date))
    return "Welcome back. Would five gentle minutes fit today?";
  if (three.filter((s) => s.effort === "Hard").length >= 2)
    return "Two recent workouts felt hard. Want a gentler plan?";
  if (
    three.filter((s) => s.plannedSets && s.activities.length < s.plannedSets)
      .length >= 2
  )
    return "Would a shorter session fit better?";
  if (
    last?.date === date &&
    series(d.history).some(
      (g) =>
        g.points.length > 1 &&
        g.points.at(-1)?.date === date &&
        g.points.at(-1)!.value >
          Math.max(...g.points.slice(0, -1).map((p) => p.value)),
    )
  )
    return "A new personal record. Want to see what changed?";
  if (last?.date === date) return "How did today’s workout feel?";
  if (m.facts.length || m.turns.length)
    return "How is your plan fitting into your day?";
  return "";
}
export function checkIn(d: Data, date: string) {
  const m = remember(d);
  return m.mute || m.dismissed === date ? "" : detect(d, date);
}
export function context(d: Data, q: string, date = day()) {
  const m = remember(d),
    p = d.profile!,
    s = stats(d.history),
    b = signal(q);
  return {
    goal: p.goal,
    experience: p.level,
    place: p.place,
    minutes: p.minutes,
    likes: p.likes,
    obstacle: p.obstacle,
    why: m.why,
    focus: m.focus,
    days: s.days.size,
    returns: s.returns,
    comparison: insight(d, q),
    recent: d.history
      .slice(-3)
      .map((x) => [
        x.date,
        x.effort,
        x.diary?.place,
        x.diary?.mood,
        x.activities.slice(0, 2).map((a) => a.name),
      ]),
    rest: d.rests.includes(date),
    returning: comeback(d, date),
    facts: m.facts.slice(-4),
    last: m.turns
      .filter((t) => t.action)
      .slice(-2)
      .map((t) => t.text.slice(0, 100)),
    prior: m.turns
      .filter((t) => t.signal === b && t.action)
      .slice(-3)
      .map((t) => [t.signal, t.action, t.decision, t.feedback, !!t.completed]),
  };
}
export function suggest(d: Data, b: Barrier | null, date = day()): Action {
  const m = remember(d),
    prev = m.turns.filter((t) => t.signal === b && t.action).at(-1);
  if (d.rests.includes(date) || b === "Low energy") return "rest";
  if (
    d.history.slice(-3).filter((s) => s.effort === "Hard").length >= 2 ||
    b === "Too difficult" ||
    comeback(d, date)
  )
    return "gentle";
  if (prev?.feedback === "Helpful" && prev.action) return prev.action;
  if (!b && m.facts.includes("Prefer short sessions")) return "short";
  if (!b && m.facts.includes("Prefer company")) return "squad";
  const a =
    b === "Training alone" || b === "Prefer company"
      ? "squad"
      : b === "Boredom"
        ? "mix"
        : b === "Visible results"
          ? "short"
          : b === "Gym confidence"
            ? "gentle"
            : b
              ? "short"
              : "progress";
  return prev?.action === a &&
    (prev.decision === "declined" || prev.feedback === "Not helpful")
    ? "progress"
    : a;
}
