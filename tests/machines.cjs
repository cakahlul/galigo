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
      localStorage.galigoJourney = JSON.stringify({
        step: 12,
        started: true,
        record: 18,
      });
    });
    await p.goto(process.env.URL || "http://localhost:4173");
    const active = (i) =>
      p.waitForSelector(
        "body.home nav button:nth-child(" + i + ")[aria-pressed=true]",
        { timeout: 90000 },
      );
    await active(1);
    assert.equal(await p.getAttribute("html", "lang"), "id");
    assert.deepEqual(
      await p
        .locator("nav button:enabled")
        .evaluateAll((buttons) => buttons.map((b) => b.ariaLabel)),
      ["Ekskavator", "Truk jungkit", "Buldoser", "Truk air", "Derek"],
    );
    await p.tap("#playback");
    assert.equal(await p.getAttribute("#playback", "aria-label"), "Putar");
    const progress = () => p.locator("#fill").evaluate((el) => el.style.width);
    const stopped = await progress();
    await p.waitForTimeout(500);
    assert.equal(await progress(), stopped);
    await p.mouse.move(175, 210);
    await p.mouse.down();
    await p.mouse.move(90, 210);
    await p.mouse.up();
    assert.equal(await p.getAttribute("#tour", "aria-pressed"), "false");
    await p.waitForFunction(
      () => parseFloat(document.querySelector("#fill").style.width) > 40,
    );
    await p.tap("#tour");
    assert.equal(await p.getAttribute("#playback", "aria-label"), "Jeda");
    for (const i of [2, 3, 4, 5, 1, 2, 3, 4, 5, 1]) {
      await active(i);
      console.log(await p.textContent("#guide label"));
    }
    await p.tap("nav button:nth-child(2)");
    await active(2);
    assert.equal(await p.getAttribute("#tour", "aria-pressed"), "false");
    await p.waitForFunction(
      () => parseFloat(document.querySelector("#fill").style.width) > 70,
    );
    await p.waitForFunction(
      () => parseFloat(document.querySelector("#fill").style.width) < 10,
    );
    await active(2);
    await p.tap("#sandpit");
    await p.tap("#back");
    await active(1);
    await p.tap("#city");
    assert.equal(await p.locator("#cards button").count(), 9);
    await p.tap("#continue");
    await p.waitForSelector('body.explore[data-step="12"]');
    assert.equal(await p.locator("nav button:enabled").count(), 1);
    const saved = await p.evaluate(() =>
      JSON.parse(localStorage.galigoJourney),
    );
    assert.equal(saved.step, 12);
    assert.equal(saved.record, 18);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
