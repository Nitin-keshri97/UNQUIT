import { useState } from "react";
import { Trash2, Plus, Check } from "lucide-react";
import { blank, categories, type Diary, type Item } from "./diary";
import { day, type Data, type Session } from "./core";
import { saveDiary } from "./companion";
export type Draft = {
  record: Diary;
  date: string;
  effort: Session["effort"];
  id?: string;
  ai?: boolean;
};
export function DiaryForm({
  initial,
  data,
  save,
  cancel,
}: {
  initial: Draft;
  data: Data;
  save: (d: Data, s: Session) => void;
  cancel: () => void;
}) {
  const [r, set] = useState(initial.record),
    [date, dateSet] = useState(initial.date),
    [effort, rate] = useState(initial.effort),
    [error, warn] = useState("");
  const [id] = useState(() => initial.id ?? crypto.randomUUID());
  function change(i: number, patch: Partial<Item>) {
    set({
      ...r,
      items: r.items.map((a, j) => (j === i ? { ...a, ...patch } : a)),
    });
  }
  function submit() {
    try {
      const d = saveDiary(data, r, date, effort, id);
      save(
        d,
        d.history.find((s) => s.id === id)!,
      );
    } catch (e) {
      warn(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "Check each name and enter positive numbers. Sets, reps and seconds must be whole numbers.",
      );
    }
  }
  return (
    <div className="companion editor">
      <div className="row">
        <span className="badge">
          {initial.ai
            ? "Groq draft"
            : r.source === "manual"
              ? "Manual entry"
              : "Local draft"}
        </span>
        <button onClick={cancel}>Cancel</button>
      </div>
      <h1>{initial.id ? "Edit workout" : "Review your workout"}</h1>
      <p>
        Check the date and each movement. Leave unknown values blank. Diary
        entries count toward active days and earn no XP.
      </p>
      <div className="fields">
        <label>
          Local date
          <input
            type="date"
            max={day()}
            value={date}
            onChange={(e) => dateSet(e.target.value)}
          />
        </label>
        <label>
          Location
          <select
            value={r.place || ""}
            onChange={(e) =>
              set({ ...r, place: (e.target.value as Diary["place"]) || null })
            }
          >
            <option value="">Unspecified</option>
            {["Gym", "Home", "Outdoors"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </div>
      {r.items.map((a, i) => {
        function number(
          key: "sets" | "reps" | "weight" | "distance" | "duration",
          label: string,
        ) {
          return (
            <label>
              {label}
              <input
                type="number"
                min="0"
                inputMode="decimal"
                step="any"
                value={a[key] ?? ""}
                placeholder="—"
                onChange={(e) =>
                  change(i, {
                    [key]:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
            </label>
          );
        }
        return (
          <article key={i}>
            <div className="row">
              <b>Movement {i + 1}</b>
              <button
                aria-label={"Remove movement " + (i + 1)}
                disabled={r.items.length === 1}
                onClick={() =>
                  set({ ...r, items: r.items.filter((_, j) => j !== i) })
                }
              >
                <Trash2 size={18} />
              </button>
            </div>
            <label>
              Exercise
              <input
                maxLength={80}
                value={a.name}
                onChange={(e) => change(i, { name: e.target.value })}
              />
            </label>
            <label>
              Type
              <select
                value={a.category}
                onChange={(e) =>
                  change(i, { category: e.target.value as Item["category"] })
                }
              >
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <div className="fields">
              {number("sets", "Sets")}
              {number("reps", "Reps per set")}
              {number("weight", "Weight")}
              <label>
                Weight unit
                <select
                  value={a.unit ?? ""}
                  onChange={(e) =>
                    change(i, {
                      unit: (e.target.value as Item["unit"]) || null,
                    })
                  }
                >
                  <option value="">Unknown</option>
                  <option>kg</option>
                  <option>lb</option>
                </select>
              </label>
              {number("distance", "Distance")}
              <label>
                Distance unit
                <select
                  value={a.distanceUnit ?? ""}
                  onChange={(e) =>
                    change(i, {
                      distanceUnit:
                        (e.target.value as Item["distanceUnit"]) || null,
                    })
                  }
                >
                  <option value="">Unknown</option>
                  <option>km</option>
                  <option>mi</option>
                  <option>m</option>
                </select>
              </label>
            </div>
            {number("duration", "Duration in seconds")}
            {a.weight && (!a.sets || !a.reps) ? (
              <small>
                How many sets and reps? These help match comparable sessions.
              </small>
            ) : null}
          </article>
        );
      })}
      {r.items.length < 12 && (
        <button
          className="secondary"
          onClick={() => set({ ...r, items: [...r.items, blank()] })}
        >
          <Plus />
          Add exercise
        </button>
      )}
      <label>
        Session effort
        <select
          value={effort ?? ""}
          onChange={(e) => rate((e.target.value as Session["effort"]) || null)}
        >
          <option value="">Unspecified</option>
          <option>Easy</option>
          <option>Medium</option>
          <option>Hard</option>
        </select>
      </label>
      <label>
        Energy or motivation
        <input
          maxLength={80}
          value={r.mood ?? ""}
          onChange={(e) => set({ ...r, mood: e.target.value || null })}
        />
      </label>
      <label>
        Optional notes
        <input
          maxLength={350}
          value={r.notes ?? ""}
          onChange={(e) => set({ ...r, notes: e.target.value || null })}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="cta" onClick={submit}>
        <Check />
        Confirm workout
      </button>
      <button onClick={cancel}>Discard draft</button>
    </div>
  );
}
