import { detail, memory, extract } from "./diary.js";
import { z } from "zod";
export const goals = [
  "Build basic fitness",
  "Get stronger",
  "Improve stamina",
  "Stay consistent",
  "Feel more energetic",
] as const;
export const kinds = ["Strength", "Cardio", "Mobility"] as const;
export const obstacles = [
  "Slow results",
  "Low energy",
  "Busy schedule",
  "Boredom",
  "Training alone",
  "Difficulty",
] as const;
export const profile = z.object({
  name: z.string().trim().min(1).max(22),
  goal: z.enum(goals),
  level: z.enum(["Beginner", "Returning", "Regular"]),
  place: z.enum(["Home", "Gym", "Outdoors"]),
  minutes: z.union([z.literal(5), z.literal(10), z.literal(15), z.literal(20)]),
  likes: z.array(z.enum(kinds)).min(1),
  obstacle: z.enum(obstacles),
});
export type Profile = z.infer<typeof profile>;
export const defaults: Profile = {
  name: "",
  goal: goals[0],
  level: "Beginner",
  place: "Home",
  minutes: 15,
  likes: ["Strength", "Cardio", "Mobility"],
  obstacle: obstacles[0],
};
export type Exercise = {
  name: string;
  kind: (typeof kinds)[number];
  art: number;
  instruction: string;
  safety: string;
  equipment: string;
  places: Profile["place"][];
  reps: number;
  level: string;
  easier?: string;
};
function exercise(
  name: string,
  k: number,
  art: number,
  instruction: string,
  safety: string,
  reps = 0,
  equipment = "None",
  easier?: string,
): Exercise {
  return {
    name,
    kind: kinds[k],
    art,
    instruction,
    safety,
    reps,
    equipment,
    level: k === 2 ? "Gentle" : "Beginner",
    places:
      equipment === "None" ? ["Home", "Gym", "Outdoors"] : ["Home", "Gym"],
    easier,
  };
}
export const catalog = [
  exercise(
    "Bodyweight Squat",
    0,
    0,
    "Sit your hips back, then press through both feet to stand.",
    "Keep knees tracking toes. Use a shallow range.",
    8,
    "None",
    "Chair Squat",
  ),
  exercise(
    "Wall Push-up",
    0,
    1,
    "Hands at chest height on a wall. Bend elbows, then gently press away.",
    "Use a stable wall and keep your body straight.",
    6,
    "Wall",
    "Stand closer",
  ),
  exercise(
    "March in Place",
    1,
    2,
    "Alternate low knee lifts at an easy rhythm.",
    "Stay upright and land softly.",
  ),
  exercise(
    "Side Reach",
    2,
    3,
    "Reach one arm overhead and lean gently away. Switch sides halfway.",
    "Avoid twisting.",
  ),
  exercise(
    "Shoulder Circles",
    2,
    4,
    "Roll both shoulders slowly up, back and down.",
    "Keep your neck relaxed.",
  ),
  exercise(
    "Walking",
    1,
    5,
    "Walk at a pace that lets you talk comfortably.",
    "Choose a clear, even path.",
  ),
  exercise(
    "Chair Squat",
    0,
    6,
    "Sit slowly on a sturdy chair and stand back up.",
    "Brace the chair against a wall.",
    6,
    "Chair",
    "Use hands for support",
  ),
  exercise(
    "Heel Raise",
    0,
    7,
    "Lift both heels, pause and lower slowly.",
    "Stay near stable support.",
    8,
  ),
  exercise(
    "Step Touch",
    1,
    2,
    "Step sideways, tap feet together and reverse.",
    "Take short steps.",
  ),
  exercise(
    "Arm Sweeps",
    2,
    4,
    "Open arms gently to the sides and return.",
    "Keep arms below shoulder height.",
  ),
  exercise(
    "Seated March",
    1,
    6,
    "Sit tall and alternate lifting each foot.",
    "Use a sturdy chair without wheels.",
    0,
    "Chair",
  ),
  exercise(
    "Standing Knee Lift",
    0,
    2,
    "Raise one knee at a time. Count both sides.",
    "Keep lifts low and controlled.",
    8,
  ),
  exercise(
    "Easy Stroll",
    1,
    5,
    "Take small relaxed steps and breathe normally.",
    "Watch the ground ahead.",
  ),
  exercise(
    "Chest Stretch",
    2,
    4,
    "Draw elbows back gently and release. Repeat slowly.",
    "Avoid arching your back.",
  ),
  exercise(
    "Ankle Mobility",
    2,
    7,
    "Rock gently from flat feet to slightly raised heels.",
    "Keep stable support within reach.",
  ),
  exercise(
    "Partial Squat",
    0,
    0,
    "Bend hips and knees slightly, then stand tall.",
    "Stay within a comfortable range.",
    6,
  ),
  exercise(
    "Seated Reach",
    2,
    6,
    "Sit tall and gently reach forward, then return.",
    "Keep both feet planted.",
    0,
    "Chair",
  ),
];
export function day(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function shift(date: string, n: number) {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + n);
  return day(d);
}
export function week(date: string) {
  return Array.from({ length: 7 }, (_, i) =>
    shift(date, i - ((new Date(date + "T12:00:00").getDay() + 6) % 7)),
  );
}
const log = z.object({
  name: z.string().min(1).max(80),
  seconds: z.number().int().nonnegative().max(86400).nullable(),
  reps: z.number().int().positive().max(9999).optional(),
});
const session = z
  .object({
    id: z.string(),
    userId: z.string().optional(),
    timezone: z.string().optional(),
    created: z.string().optional(),
    updated: z.string().optional(),
    diary: detail.optional(),
    mission: z.string(),
    date: z.iso.date(),
    activities: z.array(log).min(1),
    plannedSets: z.number().int().positive().optional(),
    effort: z.enum(["Easy", "Medium", "Hard"]).nullable(),
    xp: z.union([z.literal(0), z.literal(100)]),
    returned: z.boolean(),
  })
  .refine((s) =>
    s.diary
      ? s.xp === 0 &&
        s.activities.length === s.diary.items.length &&
        s.activities.every(
          (a, i) =>
            a.name === s.diary!.items[i].name &&
            a.seconds === s.diary!.items[i].duration,
        )
      : s.effort !== null &&
        s.activities.every(
          (a) => a.seconds !== null && catalog.some((e) => e.name === a.name),
        ),
  );
export type Session = z.infer<typeof session>;
export type Activity = z.infer<typeof log>;
export const state = z.object({
  profile: profile.optional(),
  memory: memory.optional(),
  owner: z.string().optional(),
  claimed: z.array(z.iso.date()).optional(),
  backup: z.string().optional(),
  history: z.array(session),
  rests: z.array(z.iso.date()),
});
export type Data = z.infer<typeof state>;
export function load(raw: string | null): Data {
  if (raw === null) return { history: [], rests: [] };
  const data = state.parse(JSON.parse(raw));
  const ids = new Set<string>(),
    days = new Set<string>();
  data.history = data.history.filter((s) => {
    if (ids.has(s.id)) return false;
    ids.add(s.id);
    if (s.diary)
      s.activities = s.diary.items.map((a) => ({
        name: a.name,
        reps: a.reps ?? undefined,
        seconds: a.duration,
      }));
    if (s.xp) {
      if (
        days.has(s.date) ||
        (s.plannedSets && s.activities.length !== s.plannedSets)
      )
        s.xp = 0;
      else days.add(s.date);
    }
    return true;
  });
  return data;
}
export function comeback(d: Data, date: string) {
  const last = d.history.at(-1)?.date;
  if (!last || last >= date) return false;
  let prior = shift(date, -1);
  while (d.rests.includes(prior)) prior = shift(prior, -1);
  return last < prior;
}
export function complete(d: Data, s: Omit<Session, "xp" | "returned">): Data {
  if (d.history.some((a) => a.id === s.id)) return d;
  const entry = session.parse({
    ...s,
    xp:
      s.diary ||
      d.claimed?.includes(s.date) ||
      (s.plannedSets && s.activities.length !== s.plannedSets) ||
      d.history.some((a) => a.date === s.date && a.xp)
        ? 0
        : 100,
    returned: comeback(d, s.date),
  });
  return {
    ...d,
    history: [...d.history, entry],
    claimed: entry.xp ? [...(d.claimed ?? []), entry.date] : d.claimed,
    rests: d.rests.filter((x) => x !== s.date),
  };
}
export const stages = ["The Beginning", "Growth", "Momentum", "Summit"];
export const thresholds = [0, 300, 700, 1400];
export function world(xp: number) {
  const stage = thresholds.filter((v) => v <= xp).length - 1;
  const next = thresholds[stage + 1];
  return { stage, next, percent: next ? (100 * xp) / next : 100 };
}
export type PersonalRecord = {
  name: string;
  unit: string;
  first: number;
  best: number;
  last: number;
  count: number;
};
export function stats(history: Session[]) {
  const records: Record<string, PersonalRecord> = {};
  let seconds = 0;
  for (const s of history)
    for (const a of s.activities) {
      seconds += a.seconds ?? 0;
      if (s.diary) continue;
      const rep = catalog.find((e) => e.name === a.name)?.reps;
      if (rep && !a.reps) continue;
      const value = rep ? a.reps! : a.seconds;
      if (!value) continue;
      const key = a.name + (rep ? " reps" : " seconds");
      const rec = (records[key] ??= {
        name: a.name,
        unit: rep ? "reps" : "sec",
        first: value,
        best: value,
        last: value,
        count: 0,
      });
      rec.best = Math.max(rec.best, value);
      rec.last = value;
      rec.count++;
    }
  return {
    days: new Set(history.map((s) => s.date)),
    seconds,
    xp: history.reduce((n, s) => n + s.xp, 0),
    records: Object.values(records),
    returns: history.filter((s) => s.returned).length,
  };
}
export const programs = [
  "Full Body Starter",
  "Upper Body Basics",
  "Core & Stability",
  "Lower Body Burn",
  "Mobility & Stretch",
  "Easy Cardio",
];
export const categories = [
  "Strength",
  "Strength",
  "Strength",
  "Strength",
  "Mobility",
  "Cardio",
];
export type Mission = {
  intervention?: string;
  title: string;
  minutes: number;
  steps: (Exercise & { seconds: number })[];
};
export function mission(
  p: Profile,
  history: Session[],
  energy = "Medium",
  program = -1,
  adjust = "",
  returning = false,
  date = day(),
): Mission {
  const recent = history.filter((s) => s.date >= shift(date, -3));
  const gentle =
    energy === "Low" ||
    adjust === "gentle" ||
    recent.at(-1)?.effort === "Hard" ||
    recent.some((s) => s.date === date) ||
    returning;
  const minutes = gentle || adjust === "short" ? 5 : p.minutes;
  const focus = [
    [0, 2, 1, 7, 3],
    [1, 4, 9, 13, 3],
    [11, 7, 3, 8, 0],
    [6, 0, 7, 2, 15],
    [3, 4, 9, 13, 14],
    [5, 2, 8, 10, 12],
  ][program];
  const pool = catalog.filter(
    (e) =>
      e.places.includes(p.place) &&
      (!gentle || e.kind !== "Strength") &&
      (program !== 4 || e.kind === "Mobility") &&
      (program !== 5 || e.kind === "Cardio"),
  );
  function score(e: Exercise) {
    const idx = focus?.indexOf(catalog.indexOf(e)) ?? -1;
    const used = recent
      .flatMap((s) => s.activities)
      .filter((a) => a.name === e.name).length;
    return (
      (idx >= 0 ? 40 - idx : 0) +
      (p.likes.includes(e.kind) ? 5 : 0) +
      (e.kind ===
      (p.goal === goals[1] ? "Strength" : p.goal === goals[2] ? "Cardio" : "")
        ? 3
        : 0) +
      (energy === "High" && e.kind === "Cardio" ? 2 : 0) -
      used * 4 +
      (adjust === "mix" ? catalog.indexOf(e) : 0) +
      (program === -1 && p.obstacle === "Boredom"
        ? (Number(date.slice(-2)) + catalog.indexOf(e)) % 5
        : 0)
    );
  }
  pool.sort((a, b) => score(b) - score(a));
  const steps = Array.from({ length: minutes }, (_, i) => {
    const e = pool[(i % 5) % Math.min(pool.length, 5)];
    return {
      ...e,
      reps: e.reps ? e.reps + (p.level === "Regular" ? 2 : 0) : 0,
      seconds: 45,
    };
  });
  return {
    title: returning
      ? "Comeback Reset"
      : gentle
        ? "Gentle Reset"
        : program >= 0
          ? programs[program]
          : adjust === "mix"
            ? "Fresh Mix"
            : p.goal === goals[2]
              ? "Easy Cardio"
              : p.likes.length === 1
                ? p.likes[0] + " Starter"
                : programs[0],
    minutes,
    steps,
  };
}
export function sample(date: string): Data {
  let d: Data = {
    profile: { ...defaults, name: "Alex" },
    history: [],
    rests: [],
  };
  [-13, -11, -8, -6, -4, -3].forEach((n, i) => {
    d = complete(d, {
      id: "sample" + n,
      date: shift(date, n),
      mission: programs[0],
      effort: "Medium",
      activities: [
        { name: "Wall Push-up", seconds: 30, reps: 5 + Math.floor(i * 0.6) },
        { name: "Walking", seconds: 270 + i * 30 },
      ],
    });
  });
  const diary = extract("Bench press 20 kg 3 sets 10 reps");
  d.history.push({
    id: "demo-bench",
    userId: "demo",
    mission: "Gym diary",
    date: shift(date, -11),
    effort: "Medium",
    xp: 0,
    returned: false,
    diary,
    activities: [{ name: "Bench press", seconds: null, reps: 10 }],
  });
  d.history.sort((a, b) => a.date.localeCompare(b.date));
  return d;
}
