import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Brain,
  Check,
  ChevronRight,
  History,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { catalog, shift, stats, type Data, type Session } from "./core";
import { actions } from "./coach";
import {
  blank,
  danger,
  extract,
  looksLikeLog,
  reasons,
  signal,
  unsafe,
  type Action,
  type Turn,
} from "./diary";
import {
  context,
  insight,
  persistTurn,
  remember,
  removeWorkout,
  revise,
  suggest,
  detect,
} from "./companion";
import { interpret, type Proposal } from "./orchestrate";
import { DiaryForm, type Draft } from "./DiaryForm";
import { Voice } from "./Voice";
import { TimeMachine } from "./TimeMachine";

type Props = {
  data: Data;
  date: string;
  demo: boolean;
  commit: (d: Data) => boolean;
  apply: (action: Action) => void;
  backup: string;
  uid?: string;
};
const example =
  "Aaj gym gaya tha. Bench press 30 kg ke 3 sets aur 10 reps kiye, biceps curls 10 kg se kiya aur 15 minute treadmill chala.";
export function Companion({
  data: d,
  date,
  demo,
  commit,
  apply,
  backup,
  uid,
}: Props) {
  const nav = useNavigate(),
    challenge = useLocation().state?.challenge as string | undefined,
    p = d.profile!,
    m = remember(d),
    summary = stats(d.history);
  const [guided, setGuided] = useState<Session>(),
    [page, open] = useState(challenge ? "time machine" : "home"),
    [draft, review] = useState<Draft>(),
    [text, edit] = useState(""),
    [busy, wait] = useState(false),
    [listening, listen] = useState(false),
    [note, write] = useState(""),
    [editing, setEditing] = useState<number>(),
    [message, say] = useState(""),
    [limit, more] = useState(5);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  function top() {
    document.querySelector("main")?.scrollTo(0, 0);
  }
  function go(v: string) {
    open(v);
    say("");
    top();
  }
  function update(patch: Partial<typeof m>) {
    return commit({ ...d, memory: { ...m, ...patch } });
  }
  const manual = () => {
    top();
    review({
      date,
      effort: null,
      record: { ...extract(""), items: [blank()], source: "manual" },
    });
  };
  function reply(q: string, ai?: Proposal, forced?: Action) {
    const hi = /[\u0900-\u097f]/.test(q),
      b = signal(q) ?? ai?.barrier ?? null;
    const match = insight(d, q),
      base = suggest(d, b, date);
    const caution = danger(q) || ai?.intent === "safety";
    const action = caution
      ? null
      : d.rests.includes(date)
        ? "rest"
        : (forced ??
          (b === "Visible results"
            ? base
            : ai?.intent === "progress"
              ? "progress"
              : ai?.action && [base, "rest", "progress"].includes(ai.action)
                ? ai.action
                : base));
    const last = m.turns
      .filter((t) => t.signal === b && t.feedback === "Helpful")
      .at(-1);
    const intro = forced
      ? "If it feels comfortable, revisit this activity at an easy effort. There’s no target to beat. You can log it manually or choose a gentle guided session instead."
      : /chhod|nahi|mann|thak|motiv.*kam/i.test(q) && !hi
        ? "Mehnat turant dikhna zaroori nahi hai. Apne pehle aur aaj ke records ko dekho."
        : hi
          ? "आपकी मेहनत मायने रखती है। बदलाव का समय सबके लिए अलग होता है।"
          : b === "Visible results"
            ? "It’s frustrating when you can’t see a change. Photos rarely show the whole timeline."
            : b === "Too busy"
              ? "A busy day can change the plan."
              : b === "Gym confidence"
                ? "It’s okay to start somewhere familiar."
                : b === "Training alone"
                  ? "A little company can help. Sharing is your choice."
                  : ai?.tone === "encourage"
                    ? "One small step is enough today."
                    : ai?.tone === "acknowledge"
                      ? "Thanks for telling me how it feels."
                      : "Let’s look at what you’ve recorded.";
    const evidence =
      match ||
      (hi
        ? "तुलना के लिए दो मिलते-जुलते रिकॉर्ड चाहिए।"
        : "I need two comparable entries to show a change. What movement would you like to track?");
    const reason =
      last && last.action === action ? "You marked this helpful before." : "";
    const localAction =
      action && hi
        ? {
            short: "क्या पाँच मिनट का सत्र ठीक रहेगा?",
            gentle: "क्या हल्की कसरत करना चाहेंगे?",
            rest: "आज आराम कर सकते हैं।",
            progress: "अपना रिकॉर्ड देखना चाहेंगे?",
            squad: "अपने साथियों से जुड़ना चाहेंगे?",
            mix: "क्या कोई नई गतिविधि आज़माना चाहेंगे?",
          }[action]
        : action
          ? actions[action][1]
          : "";
    const answer = caution
      ? hi
        ? "अभी व्यायाम रोकें और चिकित्सक की सलाह लें। सीने में दर्द, सांस लेने में कठिनाई या गंभीर लक्षण हों तो स्थानीय आपातकालीन सेवा को तुरंत कॉल करें।"
        : "Stop exercising and seek professional medical advice. For chest pain, trouble breathing, fainting or severe symptoms, call local emergency services now."
      : [intro, match ? "" : evidence, reason, localAction]
          .filter(Boolean)
          .join(" ");
    const t: Turn = {
      id: crypto.randomUUID(),
      date,
      text: q,
      reply: answer,
      ai: !!ai,
      signal: b,
      action,
      decision: "pending",
    };
    if (commit(persistTurn(d, t))) {
      edit("");
      go("home");
    }
  }
  async function send(q: string) {
    q = q.trim();
    if (!q || busy) return;
    if (danger(q)) return reply(q);
    if (unsafe(q)) {
      say(
        "I can help you log movement or review your journey. Try naming a workout or a barrier.",
      );
      return;
    }
    wait(true);
    say("");
    let ai: Proposal | undefined;
    try {
      if (m.ai !== false && !/^show my progress$/i.test(q))
        ai = await interpret(q, context(d, q, date));
    } catch {
      /* Local rules below. */
    }
    if (!alive.current) return;
    wait(false);
    if (ai?.intent !== "safety" && (ai?.intent === "log" || looksLikeLog(q))) {
      const parsed = extract(q, ai?.segments.length ? ai.segments : undefined),
        local = extract(q);
      const record =
        local.items.length === parsed.items.length &&
        local.items.every(
          (a, i) => a.name.toLowerCase() === parsed.items[i].name.toLowerCase(),
        )
          ? local
          : parsed;
      if (!record.items.length) record.items = [blank()];
      record.mood = record.mood ?? ai?.barrier ?? null;
      review({
        record,
        date: /yesterday|कल|\bkal\b/i.test(q) ? shift(date, -1) : date,
        effort: /\bhard\b|मुश्किल/i.test(q)
          ? "Hard"
          : /\beasy\b|आसान/i.test(q)
            ? "Easy"
            : /\bmedium\b/i.test(q)
              ? "Medium"
              : null,
        ai: !!ai,
      });
      top();
    } else reply(q, ai);
  }
  function saved(next: Data, s: Session) {
    if (!commit(next)) return;
    review(undefined);
    edit("");
    go("home");
    say(
      "Saved · " +
        s.mission +
        ". " +
        (insight(next, s.mission) || "Your activity is in your diary.") +
        " How did it feel?",
    );
  }
  if (guided)
    return (
      <div className="companion editor">
        <h2>Correct guided workout</h2>
        <p>
          Only self-reported reps and session effort can change. Timed seconds
          and rewards stay intact.
        </p>
        {guided.activities.map((a, i) =>
          a.reps !== undefined ||
          catalog.find((e) => e.name === a.name)?.reps ? (
            <label key={i}>
              {a.name} · set {i + 1}
              <input
                type="number"
                min={1}
                max={999}
                value={a.reps ?? ""}
                onChange={(e) =>
                  setGuided({
                    ...guided,
                    activities: guided.activities.map((x, j) =>
                      i === j
                        ? {
                            ...x,
                            reps: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          }
                        : x,
                    ),
                  })
                }
              />
            </label>
          ) : null,
        )}
        <label>
          Effort
          <select
            value={guided.effort!}
            onChange={(e) =>
              setGuided({
                ...guided,
                effort: e.target.value as Session["effort"],
              })
            }
          >
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>
        </label>
        <button
          className="cta"
          disabled={guided.activities.some(
            (a) =>
              a.reps !== undefined &&
              (!Number.isInteger(a.reps) || a.reps < 1 || a.reps > 999),
          )}
          onClick={() => {
            if (
              commit({
                ...d,
                history: d.history.map((s) =>
                  s.id === guided.id
                    ? { ...guided, updated: new Date().toISOString() }
                    : s,
                ),
              })
            )
              setGuided(undefined);
          }}
        >
          Save corrections
        </button>
        <button onClick={() => setGuided(undefined)}>Cancel</button>
      </div>
    );
  if (draft)
    return (
      <DiaryForm
        initial={draft}
        data={d}
        save={saved}
        cancel={() => {
          review(undefined);
          top();
        }}
      />
    );
  const latest = m.turns.at(-1);
  const history = m.turns.slice().reverse().slice(0, limit);
  function conversation(t: Turn) {
    return (
      <article key={t.id} className="response">
        <div className="row">
          <small>
            {t.date} · {t.ai ? "Groq + your records" : "Local guidance"}
          </small>
          <button
            aria-label="Delete conversation entry"
            onClick={() =>
              update({
                turns: m.turns.filter((x) => x.id !== t.id),
                active: m.active === t.id ? undefined : m.active,
              })
            }
          >
            <Trash2 size={16} />
          </button>
        </div>
        <b>{t.text}</b>
        <p>{t.reply}</p>
        {t.action && (
          <>
            <b className="lime">{insight(d, t.text)}</b>
            <small>
              {summary.days.size} active days · {summary.returns} returns
              {m.focus ? " · " + m.focus : ""}
            </small>
          </>
        )}
        {t.text.startsWith("Challenge my past self · ") && (
          <button
            className="secondary"
            onClick={() => {
              const name = t.text.slice("Challenge my past self · ".length);
              review({
                date,
                effort: null,
                record: {
                  ...extract(""),
                  source: "manual",
                  items: [blank(name)],
                },
              });
              top();
            }}
          >
            Log a comfortable repeat
          </button>
        )}
        {t.signal && !m.facts.includes(t.signal) && (
          <button
            className="secondary"
            onClick={() => update({ facts: [...m.facts, t.signal!] })}
          >
            Remember “{t.signal}”?
          </button>
        )}
        {t.action && (
          <>
            <small>
              {t.completed
                ? "Adjusted mission completed"
                : t.decision === "pending"
                  ? "Suggestion"
                  : t.decision === "accepted"
                    ? "Accepted"
                    : "Declined"}{" "}
              · {actions[t.action][0]}
            </small>
            {t.decision === "pending" && t === latest && (
              <div className="row">
                <button
                  className="cta"
                  onClick={() => {
                    if (commit(revise(d, t.id, { decision: "accepted" })))
                      apply(t.action!);
                  }}
                >
                  {actions[t.action][0]}
                </button>
                <button
                  onClick={() =>
                    commit(revise(d, t.id, { decision: "declined" }))
                  }
                >
                  No thanks
                </button>
              </div>
            )}
            <div className="tabs">
              {(["Helpful", "Not helpful"] as const).map((v) => (
                <button
                  key={v}
                  aria-pressed={v === t.feedback}
                  onClick={() => commit(revise(d, t.id, { feedback: v }))}
                >
                  {v}
                </button>
              ))}
            </div>
          </>
        )}
      </article>
    );
  }
  return (
    <div className="companion">
      <div className="row">
        <button
          disabled={busy || listening}
          aria-label="Back"
          onClick={() => (page === "home" ? nav("/") : go("home"))}
        >
          <ArrowLeft />
        </button>
        <b>UNQUIT Companion</b>
        <button
          aria-label="What I know about you"
          disabled={busy || listening}
          onClick={() => go("memory")}
        >
          <Brain className="lime" />
        </button>
      </div>
      {page === "home" && (
        <>
          <div className="row">
            <span className="orb">
              <Sparkles />
            </span>
            <div className="grow">
              <h1>Hi, {p.name}</h1>
              <p>
                {m.mute
                  ? "Your private fitness diary"
                  : detect(d, date) || "What did you try today?"}
              </p>
            </div>
          </div>
          <div className="tabs">
            {["Diary", "Time Machine", "Memory"].map((v) => (
              <button
                key={v}
                disabled={busy || listening}
                onClick={() => go(v.toLowerCase())}
              >
                {v}
              </button>
            ))}
          </div>
          {!m.why && !latest && (
            <button className="starter" onClick={() => go("memory")}>
              Reality vs Reels · Choose your focus <ChevronRight size={16} />
            </button>
          )}
          {message && <article role="status">{message}</article>}
          {!busy && latest && conversation(latest)}
          <article className="composer">
            <textarea
              maxLength={800}
              disabled={busy || listening}
              aria-label="Message Companion"
              placeholder="Tell me about a workout or what’s getting in the way…"
              value={text}
              onChange={(e) => edit(e.target.value)}
            />
            <Voice value={text} edit={edit} listening={listen} />
            <button
              className="cta"
              disabled={!text.trim() || busy || listening}
              onClick={() => send(text)}
            >
              {busy ? "Reviewing your journey…" : "Send"} <Send size={17} />
            </button>
            <small>
              {m.ai === false || !navigator.onLine
                ? "Local mode · Review extracted details carefully."
                : "Send shares text and a short fitness summary with Groq. Switch to local mode in Memory."}
            </small>
          </article>
          <button
            className="secondary"
            onClick={manual}
            disabled={busy || listening}
          >
            <Plus />
            Log manually
          </button>
          <h3>Start with a thought</h3>
          {[
            demo ? example : "I walked for 15 minutes",
            "I’m not seeing results",
            "Gym chhodne ka mann kar raha hai. Body mein koi change nahi hai.",
            "I need a shorter workout",
          ].map((q) => (
            <button
              className="starter"
              key={q}
              disabled={busy || listening}
              onClick={() => {
                edit(q);
                top();
              }}
            >
              {q}
              <ChevronRight size={16} />
            </button>
          ))}
          {!m.why && latest && (
            <article>
              <h3>Reality vs Reels</h3>
              <p>
                A transformation clip can compress months into seconds.
                Appearance goals are valid, and your timeline is your own. What
                brought you here?
              </p>
              <button className="secondary" onClick={() => go("memory")}>
                Choose my focus
              </button>
            </article>
          )}
          {history.length > 1 && <h3>Earlier conversations</h3>}
          {!busy && history.slice(1).map(conversation)}
          {limit < m.turns.length && (
            <button onClick={() => more(limit + 10)}>
              Show earlier messages
            </button>
          )}
        </>
      )}
      {page === "time machine" && (
        <TimeMachine
          history={d.history}
          date={date}
          selected={challenge}
          challenge={(name) =>
            reply("Challenge my past self · " + name, undefined, "gentle")
          }
        />
      )}
      {page === "diary" && (
        <>
          <h1>
            <BookOpen /> Workout diary
          </h1>
          <button className="cta" onClick={manual}>
            Add a workout
          </button>
          {!d.history.length && <p>No entries yet. Try logging a walk.</p>}
          {d.history
            .slice()
            .reverse()
            .map((s) => (
              <article key={s.id}>
                <small>
                  {s.date} · {s.diary?.source || "guided"} ·{" "}
                  {s.effort || "Unrated"}
                </small>
                {s.diary ? (
                  s.diary.items.map((a, i) => (
                    <div key={i}>
                      <h3>{a.name}</h3>
                      <p>
                        {[
                          a.sets && a.sets + " sets",
                          a.reps && a.reps + " reps",
                          a.weight &&
                            a.weight + " " + (a.unit || "unit unknown"),
                          a.duration && a.duration + " sec",
                          a.distance &&
                            a.distance +
                              " " +
                              (a.distanceUnit || "unit unknown"),
                        ]
                          .filter(Boolean)
                          .join(" · ") || "Activity recorded"}
                      </p>
                    </div>
                  ))
                ) : (
                  <h3>{s.mission}</h3>
                )}
                <p>
                  {[s.diary?.mood, s.diary?.notes].filter(Boolean).join(" · ")}
                </p>
                <div className="row">
                  {!s.diary && (
                    <button
                      onClick={() => {
                        setGuided(s);
                        top();
                      }}
                    >
                      Correct set
                    </button>
                  )}
                  {s.diary && (
                    <button
                      onClick={() => {
                        review({
                          record: s.diary!,
                          date: s.date,
                          effort: s.effort,
                          id: s.id,
                        });
                        top();
                      }}
                    >
                      Edit workout
                    </button>
                  )}
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          "Delete this entry? Its local XP is removed. Daily reward eligibility stays used. Shared contributions stay.",
                        )
                      ) {
                        commit(removeWorkout(d, s));
                      }
                    }}
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                </div>
              </article>
            ))}
        </>
      )}
      {page === "memory" && (
        <>
          <h1>What I know about you</h1>
          <article>
            <h3>{p.goal}</h3>
            <p>
              {p.level} · {p.place} · {p.minutes} minutes
              <br />
              {summary.days.size} active days · {summary.returns} returns
            </p>
            <button onClick={() => nav("/edit")}>
              Edit preferences <ChevronRight />
            </button>
          </article>
          <article>
            <h3>Reality vs Reels</h3>
            <p>
              Social posts often compress timelines. Choose a goal you control
              while your body changes at its own pace.
            </p>
            <label>
              What brought you here?
              <select
                value={m.why || ""}
                onChange={(e) =>
                  update({ why: (e.target.value as typeof m.why) || undefined })
                }
              >
                <option value="">Choose or clear</option>
                {reasons.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              What will you focus on?
              <select
                value={m.focus || ""}
                onChange={(e) => update({ focus: e.target.value || undefined })}
              >
                <option value="">Choose or clear</option>
                {[
                  "Finish a short session",
                  "Build consistency",
                  "Record performance",
                  "Build confidence",
                  "Return after a break",
                ].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          </article>
          <article>
            <h3>Confirmed by you</h3>
            <p>Suggestions in chat are tentative until you confirm them.</p>
            {m.facts.map((f, i) => (
              <div key={f} className="row">
                <button
                  onClick={() => {
                    write(f);
                    setEditing(i);
                  }}
                >
                  {f}
                </button>
                <button
                  aria-label={"Forget " + f}
                  onClick={() => {
                    update({ facts: m.facts.filter((_, j) => i !== j) });
                    write("");
                    setEditing(undefined);
                  }}
                >
                  <X />
                </button>
              </div>
            ))}
            <input
              maxLength={140}
              placeholder="A barrier or preference"
              aria-label="A barrier or preference"
              value={note}
              onChange={(e) => write(e.target.value)}
            />
            <button
              disabled={!note.trim()}
              onClick={() => {
                update({
                  facts: [
                    ...new Set([
                      ...m.facts.filter((_, i) => i !== editing),
                      note.trim(),
                    ]),
                  ],
                });
                write("");
                setEditing(undefined);
              }}
            >
              <Check />
              {editing === undefined ? "Remember this" : "Save correction"}
            </button>
          </article>
          <button className="secondary" onClick={() => go("diary")}>
            <History />
            Manage workouts
          </button>
          <button
            className="secondary"
            aria-pressed={!m.mute}
            onClick={() => update({ mute: !m.mute })}
          >
            In-app check-ins · {m.mute ? "Off" : "On"}
          </button>
          <button
            className="secondary"
            onClick={() => update({ ai: m.ai === false })}
          >
            Groq assistance · {m.ai === false ? "Off" : "On"}
          </button>
          <p>
            Tap a saved preference to correct it. Conversations can be deleted
            individually in Companion.
          </p>
          <p>
            Private on this browser. Anyone using this browser profile can see
            it. Clearing site data can lose anonymous access. No cross-device
            recovery.
          </p>
          {!demo && (
            <>
              <small>{backup}</small>
              <button
                className="secondary"
                disabled={!uid}
                onClick={() => {
                  if (
                    confirm(
                      d.backup
                        ? "Disable and erase the private cloud copy?"
                        : "Back up workouts, preferences and conversations to your private Firebase document?",
                    )
                  )
                    commit({ ...d, backup: d.backup ? undefined : uid });
                }}
              >
                {d.backup ? "Remove private backup" : "Enable private backup"}
              </button>
            </>
          )}
          <button
            onClick={() => {
              if (
                confirm(
                  "Forget all conversations, barriers and suggestions? Workouts stay.",
                )
              )
                commit({
                  ...d,
                  memory: { facts: [], turns: [], mute: m.mute, ai: m.ai },
                });
            }}
          >
            Clear Companion memory
          </button>
        </>
      )}
    </div>
  );
}
