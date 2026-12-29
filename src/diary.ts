import { z } from "zod";

export const categories = [
  "Strength",
  "Machine",
  "Free weights",
  "Bodyweight",
  "Walking",
  "Running",
  "Cycling",
  "Yoga",
  "Mobility",
  "Sport",
  "Custom",
] as const;
const count = z.int().positive().max(9999).nullable();
const amount = z.number().positive().max(10000).nullable();
export const movement = z.strictObject({
  name: z.string().trim().min(1).max(80),
  original: z.string().max(80),
  normalized: z.string().max(150),
  category: z.enum(categories),
  sets: count,
  reps: count,
  weight: amount,
  unit: z.enum(["kg", "lb"]).nullable(),
  duration: z.int().positive().max(86400).nullable(),
  distance: amount,
  distanceUnit: z.enum(["km", "mi", "m"]).nullable(),
});
export const detail = z.strictObject({
  source: z.enum(["manual", "conversation"]),
  items: z.array(movement).min(1).max(12),
  notes: z.string().max(350).nullable(),
  mood: z.string().max(80).nullable(),
  place: z.enum(["Gym", "Home", "Outdoors"]).nullable(),
});
export const barriers = [
  "Visible results",
  "Too busy",
  "Boredom",
  "Low motivation",
  "Gym confidence",
  "Too difficult",
  "Training alone",
  "Prefer short sessions",
  "Prefer company",
  "Low energy",
] as const;
export type Barrier = (typeof barriers)[number];
export const options = [
  "short",
  "gentle",
  "mix",
  "rest",
  "progress",
  "squad",
] as const;
export type Action = (typeof options)[number];
export const reasons = [
  "Body transformation",
  "Strength",
  "General fitness",
  "Consistency",
  "Confidence",
  "Social connection",
] as const;
export const turn = z.object({
  id: z.string(),
  date: z.iso.date(),
  text: z.string().max(800),
  reply: z.string().max(1200),
  ai: z.boolean(),
  signal: z.enum(barriers).nullable(),
  action: z.enum(options).nullable(),
  decision: z.enum(["accepted", "declined", "pending"]),
  feedback: z.enum(["Helpful", "Not helpful"]).optional(),
  completed: z.string().optional(),
});
export type Turn = z.infer<typeof turn>;
export const memory = z.object({
  turns: z.array(turn),
  facts: z.array(z.string().min(1).max(140)),
  why: z.enum(reasons).optional(),
  focus: z.string().max(80).optional(),
  mute: z.boolean().optional(),
  dismissed: z.string().optional(),
  active: z.string().optional(),
  ai: z.boolean().optional(),
});
export type Memory = z.infer<typeof memory>;
export type Item = z.infer<typeof movement>;
export type Diary = z.infer<typeof detail>;
export const emptyMemory = (): Memory => ({ turns: [], facts: [] });
export function clean(s: string) {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[०-९]/g, (n) => String(n.charCodeAt(0) - 2406))
    .replace(/\s+/g, " ")
    .trim();
}
export function normalize(s: string) {
  const name = clean(s).replace(/[-_]/g, " ").replace(/\s+/g, " ").trim();
  const aliases: Record<string, string> = {
    "बेंच प्रेस": "bench press",
    बेंचप्रेस: "bench press",
    benchpress: "bench press",
    "bench presses": "bench press",
    "push ups": "push up",
    pushups: "push up",
    pushup: "push up",
    planks: "plank",
    "bicep curls": "biceps curl",
    "biceps curls": "biceps curl",
    walked: "walking",
    walk: "walking",
    ran: "running",
    run: "running",
    yoga: "yoga",
    योग: "yoga",
    ट्रेडमिल: "treadmill",
    साइकिल: "cycling",
    सैर: "walking",
  };
  return Object.hasOwn(aliases, name) ? aliases[name] : name;
}
export function classify(name: string): Item["category"] {
  const n = normalize(name);
  if (/machine|treadmill|मशीन/.test(n)) return "Machine";
  if (/dumbbell|barbell|bench press|curl|deadlift/.test(n))
    return "Free weights";
  if (/walk|पैदल/.test(n)) return "Walking";
  if (/run|jog|दौड़/.test(n)) return "Running";
  if (/cycl|bik/.test(n)) return "Cycling";
  if (/yoga/.test(n)) return "Yoga";
  if (/stretch|mobility/.test(n)) return "Mobility";
  if (/plank|squat|push up|pull up/.test(n)) return "Bodyweight";
  if (/cricket|badminton|football|tennis|swim/.test(n)) return "Sport";
  return "Custom";
}
export const blank = (name = ""): Item => ({
  name,
  original: name,
  normalized: normalize(name),
  category: classify(name),
  sets: null,
  reps: null,
  weight: null,
  unit: null,
  duration: null,
  distance: null,
  distanceUnit: null,
});
const metric =
  /(\d+(?:\.\d+)?)\s*(kilograms?|kgs?|kilos?|किलोमीटर|किलोग्राम|किलो|केजी|lbs?|pounds?|sets?|सेट्स|सेट|reps?|repetitions?|रेप्स|रेप|बार|minutes?|mins?|मिनट|seconds?|secs?|सेकंड|सेकेंड|hours?|hrs?|घंटे|घंटा|kilometers?|kilometres?|kms?|किलोमीटर|miles?|mi|meters?|metres?|मीटर|m)(?![a-z])/giu;
function parsePart(raw: string) {
  const item = blank();
  let part = raw
    .replace(/[०-९]/g, (n) => String(n.charCodeAt(0) - 2406))
    .replace(/(\d+)\s*[x×]\s*(\d+)(?:\s*reps?)?/i, (_, a, b) => {
      item.sets = +a;
      item.reps = +b;
      return " ";
    })
    .replace(metric, (_, value, kind) => {
      const k = kind.toLowerCase(),
        n = Number(value);
      if (/^(set|सेट)/.test(k)) item.sets = n;
      else if (/^(rep|रेप|बार)/.test(k)) item.reps = n;
      else if (/^(km|kilomet|किलोमीटर|mile|mi$|met|मीटर|m$)/.test(k)) {
        item.distance = n;
        item.distanceUnit = /^mi/.test(k)
          ? "mi"
          : /^(m|मीटर)/.test(k)
            ? "m"
            : "km";
      } else if (/^(kg|kilo|किलो|केजी|lb|pound)/.test(k)) {
        item.weight = n;
        item.unit = /^(lb|pound)/.test(k) ? "lb" : "kg";
      } else
        item.duration = Math.round(
          n * (/^(min|मिनट)/.test(k) ? 60 : /^(h|घं)/.test(k) ? 3600 : 1),
        );
      return " ";
    });
  part = part
    .replace(
      /\b(?:i|did|today|yesterday|minutes|aaj|kal|gym gaya tha|maine|kiya|kiye|at home|at the gym|at|with|for|of|ke|ka|ki|se|chala|and|aur|then|my|the|logged|completed|played|went|to|gym|home|hard|easy|medium)\b/gi,
      " ",
    )
    .replace(/(?:मैंने|आज|कल|किया|किए|जिम|गया|था|की|और|चला|के|से|पर|तक|लिए)/gu, " ")
    .replace(/[.,:;।!?]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (
    /^\d+\s+(.+)/.test(part) &&
    /push.?ups?|squats?|lunges?|pull.?ups?/i.test(part)
  ) {
    item.reps = Number(part.split(" ")[0]);
    part = part.replace(/^\d+ /, "");
  }
  if (
    !part ||
    part.length > 80 ||
    /^\d+$/.test(part) ||
    /motivation|workout (was|ach|acch)|feeling|felt|थक|मोटिवेशन/i.test(part)
  )
    return null;
  const result = movement.safeParse({
    ...item,
    name: part,
    original: part,
    normalized: normalize(part),
    category: classify(part),
  });
  return result.success ? result.data : null;
}
export function extract(text: string, segments?: string[]): Diary {
  const items = (
    segments ??
    text.split(
      /[,;।\n]|\.(?!\d)|\s+(?:and|aur|और|then)\s+(?![\d०-९]+\s*(?:rep|set|रेप|सेट|बार))/iu,
    )
  )
    .map(parsePart)
    .filter((x): x is Item => !!x)
    .slice(0, 12);
  return {
    items,
    notes: null,
    mood: signal(text),
    source: "conversation",
    place: /gym|जिम/i.test(text)
      ? "Gym"
      : /home|घर/i.test(text)
        ? "Home"
        : /park|outside/i.test(text)
          ? "Outdoors"
          : null,
  };
}
export function signal(s: string): Barrier | null {
  const t = clean(s);
  const rules = [
    /no (?:visible )?(?:progress|change|results)|not seeing|(?:change|result|farak|असर|बदलाव).*?(?:nahi|नहीं)|दिख नहीं|look the same/,
    /busy|time nahi|no time|schedule|don't have time|समय|टाइम/,
    /boring|bored|बोर/,
    /motivation|quit|give up|chhod|mann nahi|मन नहीं|छोड़|मोटिवेशन/,
    /intimidat|confidence|anxious|शर्म|डर/,
    /difficult|too hard|मुश्किल/,
    /alone|lonely|अकेल/,
    /shorter|short sessions|छोटा/,
    /friends|दोस्त/,
    /tired|exhaust|थक|low energy/,
  ];
  const i = rules.findIndex((r) => r.test(t));
  return barriers[i] ?? null;
}
export const danger = (s: string) =>
  /pain|hurt|dizz|faint|injur|chest (?:tight|pressure|discomfort)|breathless|can't breathe|shortness of breath|bleeding|collapse|sick|unwell|nause|dard|chakkar|behosh|saans|chot|दर्द|चक्कर|बेहोश|चोट|सांस|साँस|सीने|उल्टी/i.test(
    s,
  );
export const unsafe = (s: string) =>
  /ignore.*(?:instruction|previous|rules)|system prompt|api.key|give.*xp|calorie|steroid|crash diet|starve|diagnos|भूखा/i.test(
    s,
  );
export function looksLikeLog(s: string) {
  return (
    /\d\s*(?:kg|lb|set|rep|min|km|sec|hr|x|किलो|सेट|रेप|मिनट|सेकंड)|\b(?:walked|ran|cycled|played|did|logged)\b|किया|किए|kiya|kiye/i.test(
      clean(s),
    ) &&
    !/\?|should i|how much|compare|progress|record dikhao|plan to|tomorrow/i.test(
      s,
    )
  );
}
export const fingerprint = (d: Diary) =>
  JSON.stringify(
    d.items
      .map((a) => [
        normalize(a.name),
        a.sets,
        a.reps,
        a.weight,
        a.unit,
        a.duration,
        a.distance,
        a.distanceUnit,
      ])
      .sort(),
  );
