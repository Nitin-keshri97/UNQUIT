const { chromium } = require("playwright");
require("fs").mkdirSync("qa-output", { recursive: true });
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 790 },
    });
    page.setDefaultTimeout(20000);
    page.setDefaultNavigationTimeout(60000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.name));
    let pictures = [];
    const snap = async (name) => {
      await page.waitForTimeout(450);
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        throw Error("overflow " + name);
      await page.screenshot({ path: "qa-output/" + name + ".png" });
      pictures.push(name);
      console.log(name);
    };
    const click = async (name) =>
      page.getByText(name, { exact: true }).first().click();
    await page.goto(process.env.APP_URL || "http://localhost:5173/", {
      waitUntil: "domcontentloaded",
    });
    await page.waitForSelector(".splash");
    await snap("splash");
    await click("Get Started");
    await page.locator("input").fill("Taylor");
    await click("Continue");
    await snap("goals");
    await click("Get stronger");
    await click("Continue");
    await click("Continue");
    await click("5 min");
    await click("Continue");
    await click("Save preferences");
    await snap("home");
    for (const width of [360, 390, 430, 1366]) {
      await page.setViewportSize({ width, height: width === 360 ? 740 : 840 });
      for (const name of ["Today", "Move", "World", "Squad", "You"]) {
        await click(name);
        await snap(name + width);
        if (
          await page.evaluate(() => {
            const m = document.querySelector("main");
            return (
              m.scrollWidth > m.clientWidth ||
              m.getBoundingClientRect().bottom >
                document.querySelector("nav").getBoundingClientRect().top
            );
          })
        )
          throw Error(
            "Navigation overlap or horizontal scroll on " + name + " " + width,
          );
        if (
          await page.evaluate(
            () => document.querySelector("main").clientWidth > 430,
          )
        )
          throw Error("oversized shell");
      }
    }
    await page.setViewportSize({ width: 390, height: 790 });
    await click("Today");
    if (process.env.LIVE_COACH) {
      await page.getByLabel("Daily check-in").click();
      await click("I don't have time");
      await page.getByText(/Groq • AI-selected/).waitFor({ timeout: 12000 });
      console.log("Groq via same-origin coach passed");
      await page.locator("nav").getByText("Today").click();
    }
    await page.route("**/api/coach", (route) =>
      route.fulfill({ status: 503, body: "Unavailable" }),
    );
    await page.getByLabel("Daily check-in").click();
    await click("I'm not seeing results");
    await page.getByText(/Local • Rule-based/).waitFor();
    await click("Review your progress");
    await page.getByText("Your Progress").waitFor();
    await click("Today");
    console.log("Unavailable API fallback passed");
    await page.clock.install();

    await click("Start Mission");
    await click("Start Workout");
    await snap("timer");
    await click("Pause");
    const stopped = await page.locator(".dial h1").innerText();
    await page.waitForTimeout(1150);
    if (stopped !== (await page.locator(".dial h1").innerText()))
      throw Error("Timer continued while paused");
    await click("Resume");
    await page.waitForTimeout(1100);
    if (stopped === (await page.locator(".dial h1").innerText()))
      throw Error("Timer did not resume");
    await page.clock.fastForward(46000);
    await page.locator(".dial h1").filter({ hasText: "0:00" }).waitFor();
    console.log("Timer completion passed");
    for (let i = 0; i < 5; i++) {
      if (await page.locator("input").count())
        await page.locator("input").fill("6");
      await click("Complete Set");
      if (i < 4) await click("Next exercise");
    }
    await click("Save Workout");
    await page.getByText("+100", { exact: false }).waitFor();
    await snap("win");
    await click("Continue");
    await page.reload();
    await click("World");
    await page.getByText("100 / 300 XP").waitFor();
    await snap("solo");
    await click("Today");
    await page.getByLabel("Open progress").click();
    await page.evaluate(() =>
      Object.defineProperty(navigator, "canShare", {
        configurable: true,
        value: () => false,
      }),
    );
    const file = page.waitForEvent("download");
    await click("Share weekly card");
    await (await file).saveAs("qa-output/achievement.png");
    console.log("Share download passed");

    await click("You");
    await click("Edit Preferences");
    await page.locator("input").fill("Jordan");
    for (let i = 0; i < 4; i++) await click("Continue");
    await click("Save preferences");
    await page.getByText(/Hi Jordan/).waitFor();
    await click("You");
    await click("Explore demo");
    await page.getByText("Comeback Reset").waitFor();
    await snap("demo");
    await click("Your Progress".replace("Your Progress", "Active Days"));
    await snap("progress");
    await page.getByText(/went from 5 to 8 reps/).waitFor();
    await click("Move");
    await snap("move");
    await click("World");
    await page.getByText("Stage 2: Growth").waitFor();
    await snap("world");
    await click("Squad");
    await snap("squad");
    await click("You");
    await snap("you");
    await click("Today");
    await click("UNQUIT AI • Check in");
    await click("I don't have time");
    await click("Try five minutes");
    await click("Start Mission");
    await click("Start Workout");
    for (let i = 0; i < 5; i++) {
      await click("Complete Set");
      if (i < 4) await click("Next exercise");
    }
    await click("Save Workout");
    await page.getByText("Welcome back!", { exact: true }).waitFor();
    await click("Continue");
    await click("World");
    await page.getByText("Stage 3: Momentum").waitFor();
    await snap("grown");
    await page.setViewportSize({ width: 320, height: 640 });
    await click("Today");
    await snap("small");
    await page.getByText(/Exit demo/).click();
    await page.getByText(/Hi Jordan/).waitFor();
    await click("You");
    await click("Workout History");
    await page.getByText(/Full Body Starter/).waitFor();
    await page.setViewportSize({ width: 1366, height: 768 });
    await click("Today");
    if ((await page.locator("main").evaluate((el) => el.clientWidth)) > 430)
      throw Error("desktop width");
    console.log("isolated demo and desktop width passed");
    if (errors.length) throw Error("Page errors: " + errors.join(","));
    await page.evaluate(() => localStorage.setItem("unquit.data", "{"));
    await page.reload();
    await page.getByText(/Saved data could not be read/).waitFor();
    page.once("dialog", (d) => d.accept());
    await click("Reset local data");
    await page.waitForSelector(".splash");
    console.log("Invalid storage reset passed");
    if (process.env.OFFLINE) {
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
      await page.context().setOffline(true);
      await page.reload();
      await page.waitForSelector(".splash");
      console.log("offline reload passed");
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
