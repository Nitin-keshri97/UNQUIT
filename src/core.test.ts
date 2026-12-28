import { describe, it, expect } from "vitest";
import {
  comeback,
  complete,
  defaults,
  load,
  mission,
  sample,
  shift,
  stats,
  world,
  week,
  type Data,
} from "./core";
import { concerns, fallback, validate } from "./coach";
const date = "2026-01-01",
  demo = sample(date);
const entry = {
  id: "work",
  date,
  activities: [{ name: "Chair Squat", seconds: 25, reps: 6 }],
  mission: "Starter",
  effort: "Medium" as const,
};
const empty: Data = { history: [], rests: [] };
describe("mission planning", () => {
  it("stays deterministic and respects time", () => {
    expect(mission(defaults, [])).toEqual(mission(defaults, []));
    expect(mission(defaults, []).steps).toHaveLength(15);
  });
  it("filters outdoors and recovery", () => {
    const m = mission({ ...defaults, place: "Outdoors" }, [], "Low");
    expect(m.minutes).toBe(5);
    expect(
      m.steps.every((e) => e.equipment === "None" && e.kind !== "Strength"),
    ).toBe(true);
  });
  it("uses previous effort", () =>
    expect(
      mission(
        defaults,
        [{ ...entry, effort: "Hard", xp: 100, returned: false }],
        "High",
        0,
        "",
        false,
        date,
      ).minutes,
    ).toBe(5));
});
it("guards duplicate sessions and same-day rewards", () => {
  const once = complete(empty, entry);
  expect(complete(once, entry)).toBe(once);
  const twice = complete(once, { ...entry, id: "two" });
  expect(twice.history).toHaveLength(2);
  expect(stats(twice.history).xp).toBe(100);
  expect(
    stats(
      complete(twice, { ...entry, id: "three", date: shift(date, 1) }).history,
    ).xp,
  ).toBe(200);
});
it("keeps genuine records and days", () => {
  const s = stats(demo.history);
  expect(s.days.size).toBe(6);
  expect(s.records[0]).toMatchObject({ first: 5, best: 8 });
  expect(s.seconds).toBe(2250);
});
it("counts planned gaps across years and skips rest days", () => {
  expect(week(date)[0]).toBe("2025-12-29");
  expect(comeback(demo, date)).toBe(true);
  expect(comeback({ ...demo, rests: ["2025-12-30", "2025-12-31"] }, date)).toBe(
    false,
  );
  expect(complete(demo, entry).history.at(-1)?.returned).toBe(true);
});
it("logs partial sessions without spending the daily reward", () => {
  const partial = complete(empty, { ...entry, plannedSets: 2 });
  expect(stats(partial.history).xp).toBe(0);
  expect(complete(partial, { ...entry, id: "full" }).history.at(-1)?.xp).toBe(
    100,
  );
});
it("deduplicates restored sessions and caps restored rewards", () => {
  const s = complete(empty, entry).history[0];
  const restored = load(
    JSON.stringify({ ...empty, history: [s, s, { ...s, id: "retry" }] }),
  );
  expect(restored.history).toHaveLength(2);
  expect(stats(restored.history).xp).toBe(100);
});
it("rejects unreviewed movements on restore", () => {
  const s = complete(empty, entry).history[0];
  expect(() =>
    load(
      JSON.stringify({
        ...empty,
        history: [{ ...s, activities: [{ name: "invented", seconds: 2 }] }],
      }),
    ),
  ).toThrow();
});
it("uses recent effort for difficult check-ins", () => {
  const x = { ...defaults, recent: ["Hard" as const], reason: concerns[5] };
  expect(fallback(x).action).toBe("rest");
  expect(() => validate(x, { message: 5, action: "gentle" })).toThrow();
});
it("handles milestones", () =>
  expect(
    [0, 299, 300, 699, 700, 1400, 1700].map((x) => world(x).stage),
  ).toEqual([0, 0, 1, 1, 2, 3, 3]));
it("round trips local JSON and rejects corrupted data", () => {
  expect(load(JSON.stringify(demo))).toEqual(demo);
  expect(() => load("{}")).toThrow();
  expect(load(null)).toEqual(empty);
});
it("rejects unsafe or arbitrary AI output", () => {
  const x = { ...defaults, recent: [], reason: concerns[6] };
  expect(validate(x, fallback(x)).action).toBe("rest");
  expect(() => validate(x, { message: 6, action: "mix" })).toThrow();
  expect(() =>
    validate(x, { message: 6, action: "rest", exercise: "sprint" }),
  ).toThrow();
});
