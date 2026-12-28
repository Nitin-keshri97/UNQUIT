import { expect, it, vi, afterEach } from "vitest";
import handler from "../api/coach";
import { concerns } from "./coach";
import { defaults } from "./core";
const { goal, likes, obstacle, minutes } = defaults;
const request = {
  goal,
  likes,
  obstacle,
  minutes,
  reason: concerns[2],
  recent: ["Easy"],
};
async function call(body: unknown) {
  const req = {
    method: "POST",
    headers: { "content-type": "application/json" },
    socket: { remoteAddress: "local" },
    body,
  };
  const res = {
    status: 200,
    value: "",
    setHeader() {},
    writeHead(n: number) {
      this.status = n;
      return this;
    },
    end(value = "") {
      this.value = value;
    },
  };
  await handler(
    req as Parameters<typeof handler>[0],
    res as unknown as Parameters<typeof handler>[1],
  );
  return res;
}
it("handles Groq throttling and timeouts without exposing provider content", async () => {
  vi.stubEnv("GROQ_API_KEY", "mock");
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response("sensitive", { status: 429 }))
    .mockRejectedValueOnce(new Error("timeout"));
  vi.stubGlobal("fetch", fetcher);
  const r = await call(request);
  expect(r.status).toBe(429);
  expect(r.value).toBe("");
  expect(fetcher.mock.calls[0][0]).toBe(
    "https://api.groq.com/openai/v1/chat/completions",
  );
  expect(fetcher.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  expect((await call(request)).status).toBe(502);
});
it("keeps symptom check-ins local", async () => {
  const f = vi.fn();
  vi.stubGlobal("fetch", f);
  expect((await call({ ...request, reason: concerns[6] })).status).toBe(422);
  expect(f).not.toHaveBeenCalled();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it("rejects oversized requests and private extra fields before calling Groq", async () => {
  expect((await call({ ...request, name: "Private" })).status).toBe(400);
  expect((await call("x".repeat(2049))).status).toBe(413);
});
it("offers a fallback signal when no key is set", async () => {
  vi.stubEnv("GROQ_API_KEY", "");
  expect((await call(request)).status).toBe(503);
});
it("accepts only safe structured choices from a mocked Groq response", async () => {
  vi.stubEnv("GROQ_API_KEY", "mock");
  function response(action: string) {
    return Response.json({
      choices: [
        { message: { content: JSON.stringify({ message: 2, action }) } },
      ],
    });
  }
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(response("short"))
      .mockResolvedValueOnce(response("unknown")),
  );
  expect(JSON.parse((await call(request)).value)).toEqual({
    message: 2,
    action: "short",
  });
  expect((await call(request)).status).toBe(502);
});
