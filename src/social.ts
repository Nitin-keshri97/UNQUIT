import { useEffect, useState } from "react";
import type { connect, RewardEvent } from "./cloud";
import type { Session } from "./core";
export const reactions = [
  "Keep going!",
  "Proud of us!",
  "We can do it!",
] as const;
export type Encouragement = (typeof reactions)[number] | "";
type Member = { name: string; reaction: Encouragement };
export type Squad = {
  code: string;
  uid: string;
  members: Record<string, Member>;
  events: RewardEvent[];
};
const env = import.meta.env;
export const configured =
  /^[A-Za-z0-9_-]{25,60}$/.test(env.VITE_FIREBASE_API_KEY ?? "") &&
  /^[a-z][a-z0-9-]{4,29}$/.test(env.VITE_FIREBASE_PROJECT_ID ?? "") &&
  /^1:\d+:web:[a-z0-9]+$/i.test(env.VITE_FIREBASE_APP_ID ?? "");
export function useSquad(demo: boolean, name: string, history: Session[]) {
  const [client, set] = useState<Awaited<ReturnType<typeof connect>>>(),
    [team, change] = useState<Squad | null>(null),
    [error, report] = useState(""),
    [reaction, react] = useState<Encouragement>("");
  const [pending, busy] = useState(false);
  const fail = (reason?: unknown) => {
    const code = (reason as { code?: string })?.code;
    report(
      code === "permission-denied"
        ? "Firestore denied access. Check the invite, squad capacity and deployed rules."
        : code === "auth/operation-not-allowed"
          ? "Anonymous sign-in is unavailable."
          : "Could not sync. Check your connection and Firebase settings.",
    );
  };
  async function update(fn: () => Promise<void>) {
    if (pending) return;
    busy(true);
    report("");
    try {
      await fn();
    } catch (e) {
      fail(e);
    } finally {
      busy(false);
    }
  }
  useEffect(() => {
    if (!configured || demo) return;
    let active = true,
      stop = () => {};
    import("./cloud")
      .then((m) => m.connect(change, fail))
      .then((c) => {
        if (active) {
          set(c);
          stop = c.close;
        } else c.close();
      })
      .catch(fail);
    return () => {
      active = false;
      stop();
    };
  }, [demo]);
  useEffect(() => {
    if (!team || !client || demo) return;
    let active = true;
    async function push() {
      for (const s of history) {
        const key = "team-" + s.id;
        if (active && s.xp && localStorage.getItem(key) === team!.code) {
          try {
            await client!.reward(team!.code, s.date);
            localStorage.removeItem(key);
            report("");
          } catch {
            fail();
          }
        }
      }
    }
    push();
    window.addEventListener("online", push);
    return () => {
      active = false;
      window.removeEventListener("online", push);
    };
  }, [team?.code, client, history, demo]);
  const squad: Squad | null = demo
    ? {
        code: "SAMPLE",
        uid: "me",
        members: {
          me: { name, reaction },
          b: { name: "Kai", reaction: "Keep going!" },
          c: { name: "Sam", reaction: "" },
        },
        events: [
          ...history
            .filter((s) => s.xp)
            .slice(2)
            .map((s) => ({ uid: "me", date: s.date })),
          { uid: "b", date: "" },
          { uid: "c", date: "" },
        ],
      }
    : team;
  return {
    squad,
    client,
    error,
    ready: !!client && !pending,
    pending,
    join: (code?: string) => client && update(() => client.join(name, code)),
    leave: () => client && update(() => client.leave(team!.code)),
    send: (r: Encouragement) =>
      demo ? react(r) : client && update(() => client.react(team!.code, r)),
  };
}
