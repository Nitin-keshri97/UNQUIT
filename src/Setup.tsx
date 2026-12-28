import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Dumbbell,
  Flame,
  Footprints,
  Zap,
} from "lucide-react";
import { Bar } from "./Workout";
import {
  defaults,
  goals,
  kinds,
  obstacles,
  profile,
  type Profile,
} from "./core";
export function Setup({
  initial,
  save,
  exit,
  preview,
}: {
  initial?: Profile;
  save: (p: Profile) => void;
  exit: () => void;
  preview: () => void;
}) {
  const [i, step] = useState(initial ? 1 : 0),
    [p, set] = useState(initial ?? defaults);
  if (!i)
    return (
      <section className="splash">
        <img src="/mark.svg" alt="" />
        <h1>
          UNQUIT<span>.</span>
        </h1>
        <p>
          See your progress before
          <br />
          you see your transformation.
        </p>
        <div className="grow" />
        <button className="cta" onClick={() => step(1)}>
          Get Started <ArrowRight />
        </button>
        <button className="demo" onClick={preview}>
          Explore demo
        </button>
      </section>
    );
  function options(
    key: Exclude<keyof Profile, "name">,
    list: readonly (string | number)[],
  ) {
    return (
      <div
        className={key === "goal" || key === "obstacle" ? "choices" : "tabs"}
      >
        {list.map((v, j) => {
          const selected =
            key === "likes" ? p.likes.some((l) => l === v) : p[key] === v;
          const Icon = [Flame, Dumbbell, Footprints, CalendarDays, Zap][j];
          return (
            <button
              key={v}
              aria-pressed={selected}
              onClick={() =>
                set({
                  ...p,
                  [key]:
                    key === "likes"
                      ? selected
                        ? p.likes.filter((l) => l !== v)
                        : [...p.likes, v]
                      : v,
                })
              }
            >
              {key === "goal" && <Icon size={29} />} {v}
              {key === "minutes" ? " min" : ""}
              {selected && (key === "goal" || key === "obstacle") && (
                <i>
                  <Check size={17} />
                </i>
              )}
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <section className="setup">
      <div className="row">
        <button
          aria-label="Back"
          onClick={() => (i === 1 && initial ? exit() : step(i - 1))}
        >
          <ArrowLeft />
        </button>
        <Bar value={20 * i} />
        <b>{i} / 5</b>
      </div>
      <div>
        <h1>
          {
            [
              "What’s your name?",
              "What’s your goal?",
              "Where do you move?",
              "Make it yours",
              "What gets in the way?",
            ][i - 1]
          }
        </h1>
        <p>
          {
            [
              "Pick a display name for your journey.",
              "We’ll personalize your fitness journey.",
              "Choose your usual workout space.",
              "Choose your daily time and favorite activities.",
              "We’ll help you find a way forward.",
            ][i - 1]
          }
        </p>
      </div>
      {i === 1 && (
        <>
          <input
            maxLength={22}
            aria-label="Display name"
            placeholder="Display name"
            value={p.name}
            onChange={(e) => set({ ...p, name: e.target.value })}
          />
          <article>
            Visible changes vary from person to person. There’s no fixed
            timeline. We’ll show the effort you put in along the way.
          </article>
        </>
      )}
      {i === 2 && options("goal", goals)}
      {i === 3 && (
        <>
          {options("place", ["Home", "Gym", "Outdoors"])}
          <h2>Experience</h2>
          {options("level", ["Beginner", "Returning", "Regular"])}
        </>
      )}
      {i === 4 && (
        <>
          {options("minutes", [5, 10, 15, 20])}
          <h2>Activities</h2>
          {options("likes", kinds)}
        </>
      )}
      {i === 5 && options("obstacle", obstacles)}
      <button
        className="cta mt-auto"
        disabled={!profile.safeParse(p).success}
        onClick={() => (i === 5 ? save(profile.parse(p)) : step(i + 1))}
      >
        {i === 5 ? "Save preferences" : "Continue"}
      </button>
    </section>
  );
}
