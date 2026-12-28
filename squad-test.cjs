const { chromium } = require("playwright");
const base = process.env.APP_URL || "http://127.0.0.1:5173/";
const click = (page, text) =>
  page.getByText(text, { exact: true }).first().click();
async function onboard(page, name) {
  await click(page, "Get Started");
  await page.locator("input").fill(name);
  for (let n = 0; n < 3; n++) await click(page, "Continue");
  await click(page, "5 min");
  await click(page, "Continue");
  await click(page, "Save preferences");
}
async function test() {
  const browser = await chromium.launch({ channel: "chrome" });
  let phase = "opening";
  const users = [];
  try {
    for (const name of ["Test A", "Test B"]) {
      const p = await browser.newPage({
        viewport: { width: 390, height: 800 },
        permissions: ["clipboard-read", "clipboard-write"],
      });
      p.setDefaultTimeout(16000);
      p.on("response", async (res) => {
        if (
          res.url().includes("identitytoolkit") &&
          res.url().includes("signUp")
        )
          console.log("Anonymous signup HTTP", res.status());
      });
      p.on("console", (m) => {
        if (m.text().includes("permission-denied"))
          console.log("Permission denied");
      });
      users.push(p);
      p.on("pageerror", (e) => console.log("page error", e.name));
      p.on("requestfailed", (r) => {
        if (r.url().includes("firestore.googleapis.com"))
          console.log("Firestore", r.failure().errorText);
      });
      await p.goto(base, { waitUntil: "domcontentloaded", timeout: 45000 });
      console.log("App opened");
      await onboard(p, name);
    }
    const [a, b] = users;
    phase = "create";
    await click(a, "Squad");
    await click(a, "Create Squad");
    await a.waitForTimeout(3500);
    await a
      .getByText("The Unquit Crew")
      .or(a.getByRole("alert"))
      .first()
      .waitFor();
    if (await a.getByRole("alert").count()) throw Error("Creation blocked");
    console.log("Created");
    phase = "invite";
    await a.bringToFront();
    await a.getByLabel("Copy invite").click();
    await a.getByText("Invite copied").waitFor();
    const url = await a.evaluate(() => navigator.clipboard.readText());
    if (!url.startsWith(base + "?join=")) throw Error();
    await b.goto(url);
    phase = "join via link";
    await b.getByLabel("Invite code").waitFor();
    console.log(
      "invite populated",
      (await b.getByLabel("Invite code").inputValue()) ===
        new URL(url).searchParams.get("join"),
    );
    await click(b, "Join Squad");
    console.log("Join submitted");
    await b.getByText("The Unquit Crew").waitFor();
    console.log("Joined locally");
    await Promise.all(users.map((p) => p.getByText("2 members").waitFor()));
    console.log("Joined and synced");
    phase = "reaction";
    await click(b, "Keep going!");
    await a.locator("article").getByText("Keep going!").waitFor();
    console.log("Reaction synced");
    phase = "reward sync";
    for (let round = 0; round < 2; round++) {
      await click(b, "Today");
      await click(b, round ? "Log another session" : "Start Mission");
      await click(b, "Start Workout");
      for (let i = 0; i < 5; i++) {
        await click(b, "Complete Set");
        if (i < 4) await click(b, "Next exercise");
      }
      await click(b, "Save Workout");
      await b
        .locator("strong")
        .filter({ hasText: round ? "+0" : "+100" })
        .waitFor();
      await click(b, "Continue");
      await click(b, "Squad");
      await a.getByText("100 / 300 XP").waitFor();
      await b.getByText("100 / 300 XP").waitFor();
    }
    await a.reload();
    await a.getByText("100 / 300 XP").waitFor();
    console.log("Shared XP and daily cap passed");
    phase = "leave";
    b.on("dialog", (d) => d.accept());
    await click(b, "Leave Squad");
    await a.getByText(/1 member/).waitFor();
    await b.getByText("Create Squad").waitFor();
    console.log("Leave synced");
  } catch (e) {
    console.error(
      "Squad check failed during",
      phase,
      e.name,
      e.message.slice(0, 65).replace(/[A-F0-9]{12}/g, "[invite]"),
    );
    for (const p of users)
      console.log(
        (await p.locator("body").innerText())
          .slice(-160)
          .replace(/[A-F0-9]{12}/g, "[invite]"),
      );
    process.exitCode = 1;
  } finally {
    for (const p of users.reverse())
      try {
        if (await p.getByText("Leave Squad").isVisible()) {
          p.removeAllListeners("dialog");
          p.on("dialog", (d) => d.accept());
          await click(p, "Leave Squad");
          await p.getByText("Create Squad").waitFor();
        }
      } catch {
        console.log("Leave unconfirmed");
      }
    await browser.close();
  }
}
test();
