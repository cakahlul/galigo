const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 640, height: 480 },
      hasTouch: true,
    });
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.addInitScript(() => {
      if (!localStorage.galigoJourney)
        localStorage.galigoJourney = JSON.stringify({
          step: 3,
          started: true,
          weather: 1,
          music: false,
        });
    });
    await p.goto(process.env.URL || "http://localhost:4173");
    await p.tap("#race");
    await p.waitForFunction(
      () => Number(document.querySelector("#points").textContent) >= 3,
      null,
      { timeout: 90000 },
    );
    await p.tap("#pause");
    const dist = () => p.locator("#distance").evaluate((el) => el.value);
    const paused = await dist();
    await p.waitForTimeout(250);
    assert.equal(await dist(), paused);
    await p.tap("#goOn");
    await p.keyboard.down("ArrowLeft");
    await p.tap("#jump");
    await p.keyboard.up("ArrowLeft");
    await p.waitForSelector("#pit[open]", { timeout: 240000 });
    assert.equal(await dist(), 360);
    const score = Number(await p.textContent("#points"));
    assert.ok(score >= 3 && score <= 36);
    await p.tap("#again");
    await p.tap("#pause");
    await p.tap("#exitRace");
    await p.reload();
    await p.waitForFunction(
      (n) => document.querySelector("#record").textContent === "★ " + n,
      score,
    );
    await p.tap("#city");
    assert.equal(await p.locator("#cards button").count(), 9);
    const saved = await p.evaluate(() =>
      JSON.parse(localStorage.galigoJourney),
    );
    assert.equal(saved.step, 3);
    assert.equal(saved.weather, 1);
    assert.equal(saved.music, false);
    console.log("Finish, replay, pause and save passed", score);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
