import { useState } from "react";
import { motion } from "motion/react";
import { Copy, Users, ChevronRight } from "lucide-react";
import { world, stages } from "./core";
import { configured, reactions, type useSquad } from "./social";
import { Bar } from "./Workout";
export function Island({ stage }: { stage: number }) {
  return (
    <motion.div
      key={stage}
      initial={{ opacity: 0, scale: 0.91 }}
      animate={{ opacity: 1, scale: 1 }}
      className="island"
      role="img"
      aria-label={stages[stage] + " island"}
      style={{
        maskImage:
          stage < 2
            ? "linear-gradient(black 85%, transparent 91%)"
            : "linear-gradient(transparent, black 4%)",
        backgroundPosition:
          (stage % 2) * 100 + "% " + Math.floor(stage / 2) * 91 + "%",
      }}
    />
  );
}
export function World({
  xp,
  personal,
  shared,
}: {
  xp: number;
  personal: number;
  shared?: number;
}) {
  const { stage, percent, next } = world(xp);
  return (
    <>
      <h1>UNQUIT World</h1>
      <div className="scene">
        <Island stage={stage} />
      </div>
      <h2>
        Stage {stage + 1}: {stages[stage]}
      </h2>
      <div className="row">
        <small>{shared === undefined ? "Solo" : "Squad"} progress</small>
        <b>
          {xp}
          {next ? " / " + next : ""} XP
        </b>
      </div>
      <Bar value={percent} />
      {next ? (
        <article className="row">
          <div className="thumb">
            <Island stage={stage + 1} />
          </div>
          <div className="grow">
            <h3>Next Unlock: {["Shelter", "Waterfall", "Beacon"][stage]}</h3>
            <p>{next - xp} XP to go</p>
            <Bar value={percent} />
          </div>
        </article>
      ) : (
        <article>Summit reached! Your beacon is lit.</article>
      )}
      <p>
        Personal XP · {personal}
        {shared !== undefined &&
          " • Your squad contribution · " + shared + " XP"}
      </p>
      <small>
        XP grows your island. It reflects participation, not physical changes.
      </small>
    </>
  );
}
export function Community({
  social,
  demo,
  preview,
}: {
  social: ReturnType<typeof useSquad>;
  demo: boolean;
  preview: () => void;
}) {
  const { squad, ready, error, join, send, leave } = social;
  const [code, set] = useState(sessionStorage.getItem("invite") || ""),
    [notice, show] = useState("");
  if (!squad)
    return (
      <>
        <h1>Your Squad</h1>
        <div className="scene">
          <Island stage={0} />
        </div>
        <article>
          <h2>Grow an island together</h2>
          <p>
            Invite up to four friends. Each daily mission adds 100 XP to your
            shared world.
          </p>
        </article>
        {configured ? (
          <>
            <button className="cta" disabled={!ready} onClick={() => join()}>
              {ready
                ? "Create Squad"
                : social.pending
                  ? "Saving…"
                  : error
                    ? "Unavailable"
                    : "Connecting…"}
            </button>
            <input
              placeholder="Invite code"
              aria-label="Invite code"
              maxLength={12}
              value={code}
              onChange={(e) => set(e.target.value.trim().toUpperCase())}
            />
            <button
              className="secondary"
              disabled={!ready || !/^([A-F0-9]{12})$/.test(code)}
              onClick={() => join(code)}
            >
              Join Squad
            </button>
            <small>
              Your squad sees your display name, contribution dates and
              reactions.
            </small>
          </>
        ) : (
          <>
            <p>Solo mode • Live squads need Firebase configuration.</p>
            <button className="cta" onClick={preview}>
              Explore demo squad
            </button>
          </>
        )}
        {error && (
          <>
            <p role="alert">{error}</p>
            <button onClick={() => location.reload()}>Reconnect</button>
          </>
        )}
      </>
    );
  const { members, events, uid } = squad,
    xp = events.length * 100,
    { next, stage, percent } = world(xp);
  const url = location.origin + "/?join=" + squad.code;
  return (
    <>
      <h1>Your Squad</h1>
      <div className="row">
        <div className="avatar">
          <Users />
        </div>
        <div className="grow">
          <span className="badge">Code: {squad.code}</span>
          <h3>{demo ? "Demo Crew" : "The Unquit Crew"}</h3>
          <small>
            {Object.keys(members).length}{" "}
            {Object.keys(members).length === 1 ? "member" : "members"}
          </small>
        </div>
        {!demo && (
          <button
            aria-label="Copy invite"
            className="icon"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                show("Invite copied");
              } catch {
                show(url);
              }
            }}
          >
            <Copy />
          </button>
        )}
      </div>
      {notice && <p>{notice}</p>}
      <article>
        <div className="row">
          <h3>Squad Progress</h3>
          <b>
            {xp}
            {next ? " / " + next : ""} XP
          </b>
        </div>
        <Bar value={percent} />
        <div className="row">
          <div className="w-2/5">
            <Island stage={stage} />
          </div>
          <b>
            Stage {stage + 1}: {stages[stage]}
          </b>
        </div>
      </article>
      <article>
        <h3>Member Contributions</h3>
        {Object.entries(members).map(([id, m]) => (
          <div className="row line" key={id}>
            <i>
              {uid === id ? (
                <img className="rounded-full" src="/avatar.svg" alt="" />
              ) : (
                m.name[0]
              )}
            </i>
            <div className="grow">
              {m.name}
              {uid === id ? " (You)" : ""}
              <small>{m.reaction}</small>
            </div>
            <b className="lime">
              {events.filter((e) => e.uid === id).length * 100} XP
            </b>
          </div>
        ))}
      </article>
      {!demo && (
        <button
          className="secondary"
          onClick={async () => {
            const text =
              "Anyone up for a short UNQUIT session together? " + url;
            try {
              if (navigator.share) await navigator.share({ text });
              else {
                await navigator.clipboard.writeText(text);
                show(
                  "Invitation copied. Send it to a teammate of your choice.",
                );
              }
            } catch (e) {
              if ((e as Error).name !== "AbortError") show(text);
            }
          }}
        >
          Invite a teammate to move together
        </button>
      )}
      <h3>Cheer on your squad</h3>
      <div className="tabs">
        {reactions.map((r) => (
          <button
            key={r}
            disabled={social.pending}
            aria-pressed={members[uid].reaction === r}
            onClick={() => send(r)}
          >
            {r}
          </button>
        ))}
      </div>
      {!demo && (
        <button
          disabled={social.pending}
          onClick={() =>
            confirm(
              "Leave this squad? Earned contributions stay on its island.",
            ) && leave()
          }
        >
          Leave Squad <ChevronRight />
        </button>
      )}
      {error && (
        <>
          <p role="alert">{error}</p>
          <button onClick={() => location.reload()}>Reconnect</button>
        </>
      )}
    </>
  );
}
