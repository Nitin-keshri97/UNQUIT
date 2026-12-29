import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  NavLink,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { MotionConfig } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  ChevronRight,
  Clock3,
  Dumbbell,
  Flame,
  Footprints,
  Globe,
  House,
  Medal,
  Pencil,
  RotateCcw,
  Sparkles,
  Star,
  UserRound,
  Users,
  Zap,
  Hexagon,
  ChartColumn,
  Shield,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";
import {
  sample,
  load,
  day,
  comeback,
  complete,
  stats,
  mission,
  world,
  stages,
  categories,
  programs,
  kinds,
  type Data,
  type Mission,
  type Session,
} from "./core";
import { Setup } from "./Setup";
import { Art, Workout, Bar } from "./Workout";
import { Progress, Stats, Week, time } from "./Progress";
import { useSquad } from "./social";
import { Island, World, Community } from "./Community";
import { Companion } from "./CompanionView";
import { remember, checkIn, revise } from "./companion";
import { CheckIn } from "./CheckIn";
const links = ["Today", "Move", "World", "Squad", "You"];
const paths = ["/", "/move", "/world", "/squad", "/you"];
const invite = new URLSearchParams(location.search).get("join");
if (invite && /^[A-F0-9]{12}$/.test(invite)) {
  sessionStorage.setItem("invite", invite);
  sessionStorage.removeItem("demo");
  history.replaceState(null, "", "/squad");
}
function App() {
  const [demo, toggle] = useState(sessionStorage.getItem("demo") === "1");
  function switchMode(to: boolean) {
    sessionStorage.setItem("demo", to ? "1" : "0");
    toggle(to);
  }
  return <Main key={+demo} demo={demo} mode={switchMode} />;
}
function Main({ demo, mode }: { demo: boolean; mode: (v: boolean) => void }) {
  const nav = useNavigate(),
    path = useLocation().pathname,
    key = demo ? "unquit.sample" : "unquit.data";
  const [error, warn] = useState(""),
    [date, setDate] = useState(day),
    [data, set] = useState<Data>(() => {
      try {
        const raw = localStorage.getItem(key);
        return !raw && demo ? sample(day()) : load(raw);
      } catch {
        warn("Saved data could not be read. Reset to start again.");
        return load(null);
      }
    });
  const [backup, status] = useState("Local storage only");
  const [owner] = useState(
    () => data.owner || (demo ? "demo" : crypto.randomUUID()),
  );
  const [energy, feel] = useState("Medium"),
    [adjust, change] = useState(""),
    [plan, start] = useState<Mission>(),
    [result, show] = useState<Session>(),
    [filter, select] = useState("All");
  const { profile: p, history: h, rests } = data,
    summary = stats(h);
  const social = useSquad(demo, p?.name || "", h),
    team = social.squad;
  const client = social.client;
  useEffect(() => {
    if (demo || !client) return;
    let alive = true;
    const sync = async () => {
      const remove = localStorage.getItem("unquit.erase") === client!.uid;
      if (!remove && !data.backup) {
        status("Local storage only");
        return;
      }
      if (!remove && data.backup !== client!.uid) {
        status("Identity changed. Private backup paused.");
        return;
      }
      if (!navigator.onLine) {
        status("Offline · changes queued on this device");
        return;
      }
      const payload = JSON.stringify(data);
      if (!remove && payload.length > 200000) {
        status("Backup full · latest changes are local only");
        return;
      }
      status("Updating private copy…");
      try {
        await client!.privateCopy(remove ? null : payload);
        if (remove) localStorage.removeItem("unquit.erase");
        if (alive)
          status(remove ? "Private copy removed" : "Private copy updated");
      } catch {
        if (alive)
          status(
            "Private sync unavailable · check Firebase rules. Local changes retained.",
          );
      }
    };
    sync();
    window.addEventListener("online", sync);
    return () => {
      alive = false;
      window.removeEventListener("online", sync);
    };
  }, [client, data, demo]);
  const mem = remember(data);
  const active = mem.turns.find(
    (t) =>
      t.id === mem.active &&
      t.date === date &&
      !t.completed &&
      t.decision === "accepted",
  );
  const prompt = checkIn(data, date);
  const xp = team ? team.events.length * 100 : summary.xp,
    { stage, next, percent } = world(xp);
  const returning = comeback(data, date),
    rest = rests.includes(date),
    done = summary.days.has(date);
  useEffect(() => {
    const timer = setInterval(() => setDate(day()), 5000);
    function sync(e: StorageEvent) {
      if (e.key === key) location.reload();
    }
    window.addEventListener("storage", sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", sync);
    };
  }, [key]);
  useEffect(() => {
    change("");
    feel("Medium");
  }, [date]);
  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector("main")?.scrollTo(0, 0);
  }, [path, plan, result]);
  function commit(d: Data) {
    try {
      d = { ...d, owner };
      if (!demo && data.backup && !d.backup)
        localStorage.setItem("unquit.erase", data.backup);
      localStorage.setItem(key, JSON.stringify(d));
      set(d);
      warn("");
      return true;
    } catch {
      warn("Storage unavailable. Free space and retry.");
      return false;
    }
  }
  function reset() {
    if (
      confirm(
        "Erase this local profile, preferences and workout history? Shared contributions remain.",
      )
    ) {
      if (!demo) for (const s of h) localStorage.removeItem("team-" + s.id);
      if (!demo && data.backup)
        localStorage.setItem("unquit.erase", data.backup);
      localStorage.removeItem(key);
      location.replace("/");
    }
  }
  function preview() {
    mode(true);
    nav(path === "/squad" ? path : "/");
  }
  function restDay() {
    commit({
      ...data,
      rests: rest
        ? rests.filter((d) => d !== date)
        : [...new Set([...rests, date])],
    });
    nav("/");
  }
  function save(s: Omit<Session, "xp" | "returned">) {
    const now = new Date().toISOString();
    let d = complete(data, {
      ...s,
      userId: owner,
      created: now,
      updated: now,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    if (
      active &&
      plan?.intervention === active.id &&
      s.plannedSets === s.activities.length
    )
      d = revise(d, active.id, { completed: s.id });
    if (d === data) return;
    setDate(s.date);
    if (team && !demo && d.history.at(-1)?.xp) {
      try {
        localStorage.setItem("team-" + s.id, team.code);
      } catch {
        warn("Storage unavailable. Free space and retry.");
        return;
      }
    }
    if (commit(d)) {
      show(d.history.at(-1));
      start(undefined);
      change("");
      nav("/", { replace: true });
    }
  }
  const back = (
    <button className="back" onClick={() => nav("/")}>
      <ArrowLeft /> Today
    </button>
  );
  function screen() {
    if (!p || path === "/edit")
      return (
        <Setup
          initial={p}
          exit={() => nav("/you")}
          save={(profile) => {
            if (commit({ ...data, profile }))
              nav(!p && sessionStorage.getItem("invite") ? "/squad" : "/");
          }}
          preview={preview}
        />
      );
    if (plan)
      return <Workout plan={plan} exit={() => start(undefined)} save={save} />;
    if (result)
      return (
        <section className="success">
          <div className="medal">
            <Hexagon />
            <Check />
          </div>
          <h1>
            {result.plannedSets === result.activities.length
              ? "Mission Completed!"
              : "Activity logged!"}
          </h1>
          <strong>
            +{result.xp} <span>XP</span>
          </strong>
          <div className="stats">
            <article>
              <Flame />
              {time(stats([result]).seconds)}
              <small>Duration</small>
            </article>
            <article>
              <Dumbbell />
              {result.activities.length}
              <small>Sets</small>
            </article>
            <article>
              <Zap />
              {result.effort}
              <small>Effort</small>
            </article>
          </div>
          <article className="flex gap-3 text-left">
            <Medal className="lime" />
            <div>
              <h3>
                {result.returned ? "Welcome back!" : "Small win, big progress!"}
              </h3>
              <p>
                You’ve logged {h.length}{" "}
                {h.length === 1 ? "workout" : "workouts"}.{" "}
                {result.xp
                  ? "Every small effort matters."
                  : result.plannedSets !== result.activities.length
                    ? "Your completed sets count."
                    : "Daily XP already earned."}
              </p>
            </div>
          </article>
          <button
            className="secondary"
            onClick={() => {
              show(undefined);
              nav("/companion");
            }}
          >
            <Sparkles className="lime" /> How did that feel?
          </button>
          <button className="cta mt-auto" onClick={() => show(undefined)}>
            Continue
          </button>
        </section>
      );
    const make = (i = -1) =>
      mission(
        p!,
        h,
        energy,
        i,
        i === -1 ? adjust || (active?.action ?? "") : "",
        returning && i === -1,
        date,
      );
    const today = make();
    if (active && ["gentle", "short", "mix"].includes(active.action ?? ""))
      today.intervention = active.id;
    if (path === "/companion")
      return (
        <Companion
          data={{ ...data, owner }}
          date={date}
          commit={commit}
          demo={demo}
          uid={client?.uid}
          backup={backup}
          apply={(a) => {
            if (a === "squad" || a === "progress") {
              nav("/" + a);
              return;
            }
            if (a === "rest") {
              change("");
              nav("/");
              return;
            }
            change(a);
            nav("/");
          }}
        />
      );
    if (path === "/move")
      return (
        <>
          <h1>Move</h1>
          <div className="tabs">
            {["All", ...kinds].map((k) => (
              <button
                key={k}
                aria-pressed={filter === k}
                onClick={() => select(k)}
              >
                {k}
              </button>
            ))}
          </div>
          {programs.map((title, i) =>
            filter === "All" || filter === categories[i] ? (
              <button
                className="program"
                key={title}
                onClick={() => start(make(i))}
              >
                <Art n={[0, 1, 2, 6, 3, 5][i]} />
                <div className="grow">
                  <h3>{title}</h3>
                  <p>
                    {make(i).minutes} min • 
                    {make(i).title === title ? "Beginner" : make(i).title}
                  </p>
                </div>
                <i>
                  <ChevronRight />
                </i>
              </button>
            ) : null,
          )}
          <small>Plans adapt to your energy and recent effort.</small>
        </>
      );
    if (path === "/world")
      return (
        <World
          xp={xp}
          personal={summary.xp}
          shared={
            team
              ? team.events.filter((e) => e.uid === team.uid).length * 100
              : undefined
          }
        />
      );
    if (path === "/squad")
      return <Community social={social} demo={demo} preview={preview} />;
    if (path === "/you")
      return (
        <>
          <div className="profile">
            <div className="avatar">
              <img src="/avatar.svg" alt="" />
            </div>
            <h2>{p.name}</h2>
            <span className="badge">Fitness {p.level}</span>
          </div>
          <div className="stats">
            <article>
              <Zap />
              {summary.days.size}
              <small>Active Days</small>
            </article>
            <article>
              <Star />
              {h.length}
              <small>Workouts</small>
            </article>
            <article>
              <Medal />
              {summary.xp}
              <small>Total XP</small>
            </article>
          </div>
          <article>
            {[
              "Edit Preferences",
              "My Records",
              "Workout History",
              "Comeback History · " + summary.returns,
              "Privacy & Data",
            ].map((v, i) => {
              const Icon = [Pencil, ChartColumn, Clock3, RotateCcw, Shield][i];
              return (
                <button
                  className="line"
                  key={v}
                  onClick={() =>
                    nav(
                      ["/edit", "/records", "/history", "/returns", "/privacy"][
                        i
                      ],
                    )
                  }
                >
                  <Icon />
                  {v}
                  <ChevronRight className="ml-auto" />
                </button>
              );
            })}
          </article>
          <Week days={summary.days} date={date} />
          <p>
            {p.goal} · {p.place} · {p.minutes} min
            <br />
            {p.likes.join(", ")} · {p.obstacle}
          </p>
          {!demo && (
            <button className="secondary" onClick={preview}>
              Explore demo
            </button>
          )}
        </>
      );
    if (path === "/privacy")
      return (
        <>
          {back}
          <h1>Privacy & Data</h1>
          <article>
            Daily XP is based on self-reported completion. Squad rewards are
            limited to one event per local date. Physical activity and device
            time cannot be verified.
          </article>
          <article>
            Preferences and workouts are stored in this browser. Anonymous
            Firebase access, when enabled, links squad membership to this
            browser. Members see your name at joining, reaction and daily
            contribution dates. Leave your squad before clearing site data.
            Local reset keeps your anonymous account and shared events.
          </article>
          <article>
            Companion saves conversations locally. When enabled, it sends the
            current text, selected memories and recent activity to Groq.
            Optional private backup uses your anonymous Firebase ID. Voice input
            may use a browser speech service.
          </article>
          <article>
            AI check-ins send selected concerns, goals, preferences and recent
            effort ratings to the server for Groq guidance. Workout history and
            reps stay on your device.
          </article>
          <button className="secondary" onClick={reset}>
            Reset local data
          </button>
        </>
      );
    if (path === "/coach")
      return (
        <>
          {back}
          <CheckIn
            data={data}
            demo={demo}
            apply={(a) => {
              if (a === "rest") {
                if (!rest && !done) restDay();
                else nav("/");
                return;
              }
              if (["progress", "squad"].includes(a)) nav("/" + a);
              else {
                if (rest) restDay();
                change(a);
                nav("/");
              }
            }}
          />
        </>
      );
    const index = ["/progress", "/records", "/history", "/returns"].indexOf(
      path,
    );
    if (index >= 0)
      return (
        <>
          <Progress
            companion={(name) =>
              nav("/companion", {
                state: name ? { challenge: name } : undefined,
              })
            }
            key={path}
            date={date}
            history={h}
            page={index}
            demo={demo}
          />
        </>
      );
    return (
      <>
        <header className="row">
          <button
            className="avatar"
            onClick={() => nav("/you")}
            aria-label="Profile"
          >
            <img src="/mark.svg" alt="" />
          </button>
          <div className="grow">
            <h2>Hi {p.name} 👋</h2>
            <p>
              {returning
                ? "Welcome back. Your progress is safe."
                : done
                  ? "You showed up today!"
                  : "Let’s keep the momentum going!"}
            </p>
          </div>
          <button aria-label="Daily check-in" onClick={() => nav("/coach")}>
            <Bell />
          </button>
        </header>
        <Week days={summary.days} date={date} />
        <div className="companion-entry">
          <button onClick={() => nav("/companion")}>
            <span className="orb">
              <Sparkles />
            </span>
            <div>
              <b>UNQUIT Companion</b>
              <small>{prompt || "Talk, log a workout or revisit a win"}</small>
            </div>
            {!prompt && <ChevronRight />}
          </button>
          {prompt && (
            <button
              aria-label="Dismiss check-in"
              onClick={() =>
                commit({ ...data, memory: { ...mem, dismissed: date } })
              }
            >
              <span aria-hidden>×</span>
            </button>
          )}
        </div>
        <article className="mission">
          <div className="row">
            <h3>Today’s Mission</h3>
            <span className="badge">
              {rest ? "Recovery" : "Beginner • " + today.minutes + " min"}
            </span>
          </div>
          <div className="row">
            <div>
              <h2>{rest ? "Rest day" : today.title}</h2>
              <p>
                {rest
                  ? "Take your time. Your progress stays."
                  : returning
                    ? summary.xp +
                      " XP saved. Ease back with five gentle minutes."
                    : active &&
                        ["short", "gentle", "mix"].includes(active.action ?? "")
                      ? "Your Companion plan is ready. Work at a comfortable pace."
                      : done
                        ? h.some((s) => s.date === date && s.xp)
                          ? "Daily XP earned. Extra sessions are optional."
                          : "Activity logged. Take a break whenever you need it."
                        : adjust
                          ? "Your check-in updated this plan."
                          : "A simple, effective workout to keep you active and strong."}
              </p>
            </div>
            <Art n={8} />
          </div>
          <button
            className="cta"
            onClick={() => (rest ? restDay() : start(today))}
          >
            {rest
              ? "View Mission"
              : done
                ? "Log another session"
                : "Start Mission"}{" "}
            <ArrowRight />
          </button>
        </article>
        <div className="row">
          <h2>Invisible Progress</h2>
          <button aria-label="View progress" onClick={() => nav("/progress")}>
            <ChevronRight />
          </button>
        </div>
        <button
          aria-label="Open progress"
          className="plain"
          onClick={() => nav("/progress")}
        >
          <Stats history={h} />
        </button>
        <button className="secondary" onClick={() => nav("/coach")}>
          <Sparkles className="lime" /> UNQUIT AI • Check in{" "}
          <ChevronRight className="ml-auto" />
        </button>
        <div className="row">
          <b>Energy</b>
          <div className="tabs">
            {["Low", "Medium", "High"].map((v) => (
              <button
                key={v}
                aria-pressed={energy === v}
                onClick={() => {
                  feel(v);
                  change("");
                }}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
        <button className="program" onClick={() => nav("/world")}>
          <div className="thumb">
            <Island stage={stage} />
          </div>
          <div className="grow">
            <h3>{stages[stage]}</h3>
            <p>
              {xp}
              {next ? " / " + next : ""} XP
            </p>
            <Bar value={percent} />
          </div>
          <ChevronRight />
        </button>
        <button className="secondary" onClick={() => nav("/squad")}>
          <Users />
          {team
            ? Object.values(team.members).find((m) => m.reaction)?.reaction ||
              team.events.length + " squad contributions"
            : "Explore Squad"}
          <ChevronRight className="ml-auto" />
        </button>
        {!done && !rest && <button onClick={restDay}>Take a rest day</button>}
      </>
    );
  }
  const full = !p || path === "/edit" || plan || result;
  return (
    <main className={full ? "full" : ""}>
      {demo && (
        <button
          className="demoBanner"
          onClick={() => {
            mode(false);
            nav("/");
          }}
        >
          Demo • Sample data  /  Exit demo
        </button>
      )}
      {error && (
        <div role="alert">
          {error}
          <button onClick={reset}>Reset local data</button>
        </div>
      )}
      {error.startsWith("Saved data") ? null : screen()}
      {!full && (
        <nav>
          {links.map((label, i) => {
            const Icon = [House, Footprints, Globe, Users, UserRound][i];
            return (
              <NavLink
                key={label}
                to={paths[i]}
                className={({ isActive }) =>
                  isActive ||
                  (i === 0 &&
                    ["/progress", "/coach", "/companion"].includes(path)) ||
                  (i === 4 &&
                    ["/records", "/history", "/returns", "/privacy"].includes(
                      path,
                    ))
                    ? "active"
                    : ""
                }
              >
                <Icon />
                {label}
              </NavLink>
            );
          })}
        </nav>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(
  <MotionConfig reducedMotion="user">
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </MotionConfig>,
);
