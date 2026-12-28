import { z } from "zod";
import { goals, obstacles, kinds } from "./core.js";
export const concerns = [
  "I'm not seeing results",
  "I'm too tired",
  "I don't have time",
  "Workouts are getting boring",
  "I feel alone",
  "My workout feels too difficult",
  "Pain, dizziness or feeling unwell",
] as const;
export const input = z.strictObject({
  reason: z.enum(concerns),
  goal: z.enum(goals),
  likes: z.array(z.enum(kinds)).min(1).max(3),
  obstacle: z.enum(obstacles),
  minutes: z.number().int().min(5).max(20),
  recent: z.array(z.enum(["Easy", "Medium", "Hard"])).max(7),
});
export const actions = {
  short: [
    "Try five minutes",
    "A smaller time commitment can make starting easier.",
  ],
  gentle: [
    "Switch to gentle movement",
    "A lighter plan leaves more room for recovery.",
  ],
  mix: [
    "Try a different mix",
    "A change of movements can bring back curiosity.",
  ],
  rest: ["Rest today", "Taking a break keeps all your earned progress."],
  squad: ["Open Squad", "A shared goal gives you people to check in with."],
  progress: [
    "Review your progress",
    "Logged days and personal records can show changes before you see them.",
  ],
};
export const messages = [
  "Every visit counts, even when you can’t see a change.",
  "It’s okay to take a break.",
  "A few free minutes are enough for a small win.",
  "Your routine can change with you.",
  "You don’t have to do this alone.",
  "You can choose a pace that feels manageable.",
  "Stop exercising. Seek medical advice for concerning symptoms.",
];
export const answer = z.strictObject({
  message: z.int().min(0).max(6),
  action: z.enum(["short", "gentle", "mix", "rest", "squad", "progress"]),
});
export type Advice = z.infer<typeof answer>;
export function fallback(x: z.infer<typeof input>): Advice {
  const message = concerns.indexOf(x.reason);
  const action = (
    ["progress", "rest", "short", "mix", "squad", "gentle", "rest"] as const
  )[message];
  return {
    message,
    action: x.recent.at(-1) === "Hard" && message === 5 ? "rest" : action,
  };
}
export function allowed(x: z.infer<typeof input>) {
  if (x.reason === concerns[5] && x.recent.at(-1) === "Hard") return ["rest"];
  return [
    ["progress", "short", "gentle"],
    ["rest"],
    ["short", "rest"],
    ["mix", "short"],
    ["squad", "progress"],
    ["gentle", "rest"],
    ["rest"],
  ][concerns.indexOf(x.reason)];
}
export function validate(x: z.infer<typeof input>, value: unknown) {
  const a = answer.parse(value),
    base = fallback(x);
  if (
    a.message !== base.message &&
    !(base.message < 6 && [0, 1, 5].includes(a.message))
  )
    throw Error();
  if (!allowed(x).includes(a.action)) throw Error();
  return a;
}
