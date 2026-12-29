import { request, checked, instruction, format } from "../src/orchestrate.js";
import {
  allowed,
  concerns,
  actions,
  input,
  messages,
  validate,
} from "../src/coach.js";
import type { IncomingMessage, ServerResponse } from "node:http";
const limits = new Map<string, number[]>();
export default async function handler(
  req: IncomingMessage & { body: unknown },
  res: ServerResponse,
) {
  res.setHeader("Cache-Control", "no-store");
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return res.writeHead(405).end();
  const companion = request.safeParse(req.body);
  const max = companion.success ? 12000 : 2048;
  if (
    Number(req.headers["content-length"]) > max ||
    Buffer.byteLength(JSON.stringify(req.body ?? null)) > max
  )
    return res.writeHead(413).end();
  const data = input.safeParse(req.body);
  if (!data.success && !companion.success) return res.writeHead(400).end();
  if (data.success && data.data.reason === concerns[6])
    return res.writeHead(422).end();
  const key = process.env.GROQ_API_KEY;
  if (!key) return res.writeHead(503).end();
  const ip = String(
    req.headers["x-vercel-forwarded-for"] ?? req.socket.remoteAddress,
  );
  const recent = (limits.get(ip) ?? []).filter((t) => Date.now() - t < 60000);
  if (recent.length >= 6) return res.writeHead(429).end();
  if (limits.size >= 3000 && !limits.has(ip))
    limits.delete(limits.keys().next().value!);
  limits.set(ip, [...recent, Date.now()]);
  try {
    const x = data.success ? data.data : undefined,
      model = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-20b";
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(7000),
      redirect: "error",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key,
      },
      body: JSON.stringify({
        model,
        response_format: companion.success ? format : { type: "json_object" },
        temperature: 0,
        max_completion_tokens: companion.success ? 1100 : 640,
        ...(model.startsWith("openai/gpt-oss")
          ? { reasoning_effort: "low", include_reasoning: false }
          : {}),
        messages: companion.success
          ? [
              { role: "system", content: instruction },
              { role: "user", content: JSON.stringify(companion.data) },
            ]
          : [
              {
                role: "system",
                content:
                  'Choose a supportive fitness check-in response. Return exactly JSON {"message":integer,"action":string}. Message is a zero-based index into messages. Select an allowed action using preferences and recent effort, oldest to newest. Prefer rest for fatigue or repeated hard efforts. Never add exercises or text.',
              },
              {
                role: "user",
                content: JSON.stringify({
                  checkIn: x,
                  messages,
                  actions,
                  allowed: allowed(x!),
                }),
              },
            ],
      }),
    });
    if (r.status === 429) {
      res.setHeader("Retry-After", "60");
      return res.writeHead(429).end();
    }
    if (!r.ok) throw Error();
    const body = (await r.json()).choices?.[0]?.message?.content;
    if (
      typeof body !== "string" ||
      body.length > (companion.success ? 2400 : 200)
    )
      throw Error();
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify(
        companion.success
          ? checked(companion.data.message, JSON.parse(body))
          : validate(x!, JSON.parse(body)),
      ),
    );
  } catch {
    res.writeHead(502).end();
  }
}
