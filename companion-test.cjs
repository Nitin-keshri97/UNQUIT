const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.APP_URL || "http://127.0.0.1:5193/";
const fs = require("fs");
fs.mkdirSync("qa-output/companion", { recursive: true });
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const p = await browser.newPage({ viewport: { width: 390, height: 840 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.url().endsWith("/api/coach")) console.log("coach HTTP", r.status());
  });
  p.setDefaultTimeout(30000);
  const el = (t) => p.getByText(t, { exact: true }).first(),
    click = (t) => el(t).click();
  const snap = async (n) => {
    await p.waitForTimeout(300);
    assert(
      await p.evaluate(() => {
        const m = document.querySelector("main");
        return m.scrollWidth <= m.clientWidth + 1 && m.clientWidth <= 430;
      }),
      "width " + n,
    );
    await p.screenshot({ path: "qa-output/companion/" + n + ".png" });
    console.log(n);
  };
  const send = async (t) => {
    await p.getByLabel("Message Companion").fill(t);
    await click("Send");
  };
  try {
    await p.goto(base, { waitUntil: "domcontentloaded", timeout: 60000 });
    await click("Explore demo");
    await click("UNQUIT Companion");
    for (const width of [360, 390, 430, 1366]) {
      await p.setViewportSize({ width, height: 840 });
      await snap("home" + width);
    }
    await p.setViewportSize({ width: 390, height: 840 });
    const workout =
      "Aaj gym gaya tha. Bench press 30 kg ke 3 sets aur 10 reps kiye, biceps curls 10 kg se kiya aur 15 minute treadmill chala.";
    await send(workout);
    await el("Review your workout").waitFor();
    console.log("Extraction", await p.locator(".editor .badge").innerText());
    await snap("review");
    await click("Cancel");
    assert.equal(
      await p.evaluate(() => localStorage.getItem("unquit.sample")),
      null,
    );
    await send(workout);
    await el("Review your workout").waitFor();
    console.log(
      "Review fields",
      await p
        .locator(".editor input")
        .evaluateAll((es) => es.map((e) => e.value)),
    );
    assert.equal(
      await p.getByLabel("Weight", { exact: true }).first().inputValue(),
      "30",
    );
    await p.getByLabel("Weight", { exact: true }).first().fill("31");
    await click("Confirm workout");
    await p.getByText(/Saved ·/).waitFor();
    await p.reload();
    await click("Time Machine");
    console.log("Series", await p.locator("select option").allTextContents());
    await p.locator(".compare").getByText(/31 kg/).waitFor();
    await snap("machine");
    await p.getByLabel("Back", { exact: true }).click();
    await send(
      "Gym chhodne ka mann kar raha hai. Body mein koi change nahi hai.",
    );
    await p.locator(".response").first().waitFor();
    console.log(
      "Response",
      await p.locator(".response small").first().innerText(),
    );
    await p
      .getByText(/20 → 31 kg/)
      .first()
      .waitFor();
    await p.locator(".response").first().scrollIntoViewIfNeeded();
    await snap("support");
    await p.locator(".response .secondary").first().click();
    await click("Memory");
    await el("Visible results").waitFor();
    await snap("memory");
    await click("Visible results");
    await p.getByLabel("A barrier or preference").fill("Prefer short sessions");
    await click("Save correction");
    await el("Prefer short sessions").waitFor();
    await p.getByLabel("Forget Prefer short sessions").click();
    await p.reload();
    await click("Memory");
    assert.equal(await el("Visible results").count(), 0);
    await p.getByLabel("Back", { exact: true }).click();
    await click("Diary");
    await snap("diary");
    await click("Edit workout");
    await p.getByLabel("Weight", { exact: true }).first().fill("30");
    await click("Confirm workout");
    await click("Time Machine");
    await p.locator(".compare").getByText(/30 kg/).waitFor();
    await p.getByLabel("Back", { exact: true }).click();
    await p.context().setOffline(true);
    await send("I played badminton for 20 minutes");
    await el("Local draft").waitFor();
    await click("Confirm workout");
    await p.getByText(/Saved ·/).waitFor();
    await send("I have chest pain");
    await p
      .getByText(/Stop exercising/)
      .first()
      .waitFor();
    await send("I am too busy");
    await click("No thanks");
    await send("I am bored");
    await p.locator(".response .cta").first().click();
    await el("Today’s Mission").waitFor();
    await click("UNQUIT Companion");
    await p.context().setOffline(false);
    await click("Diary");
    p.once("dialog", (dlg) => dlg.accept());
    await click("Delete");
    await p.reload();
    await click("Diary");
    assert.equal(await el("badminton").count(), 0);
    await p.getByText(/Exit demo/).click();
    await el("Get Started").waitFor();
    assert.equal(
      await p.evaluate(() => localStorage.getItem("unquit.data")),
      null,
    );
    assert.deepEqual(errors, []);
    console.log(
      "Diary, memory, editing, cancellation, safety, isolation and offline checks passed",
    );
  } catch (e) {
    console.error(errors, e.message.slice(0, 400));
    await p.screenshot({ path: "qa-output/companion/failure.png" });
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
