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
      reducedMotion: "reduce",
    });
    p.on("pageerror", (err) => {
      throw err;
    });
    await p.goto(process.env.URL || "http://localhost:4173");
    await p.tap("#city");
    await p.tap("#paint");
    for (const button of await p.locator("#paints button").all())
      await button.tap();
    await p.tap("#paint");
    await p.tap("#weather");
    await p.tap("#free");
    for (const button of await p.locator("#tools button").all()) {
      await button.tap();
      await p.tap("canvas", { position: { x: 320, y: 240 } });
    }
    await p.tap("#back");
    for (let project = 7; project <= 9; project++) {
      const tile = "#cards button:nth-child(" + project + ")";
      await p.tap(tile);
      for (let j = 0; j < 3; j++) {
        await p.press("body.explore nav button:enabled", "Enter");
        await p.press("body.drive canvas:first-of-type", "Enter");
        await p.waitForSelector("body.work #lesson");
        if (project === 9) {
          const name = await p.locator("#lesson b").textContent();
          assert.equal(name, j === 0 ? "Tanah" : "Fosil");
          await p.tap("#lesson");
        }
        await p.press("body.work canvas:first-of-type", "Enter");
      }
      await p.waitForSelector("body.landing");
      await p.reload();
      await p.tap("#city");
      await p.waitForSelector(tile);
      const rating = p.locator(tile + " small");
      assert.equal(await rating.getAttribute("aria-label"), "3 dari 3 bintang");
      assert.equal(await rating.locator("img").count(), 3);
      assert.ok(
        await rating
          .locator("img")
          .evaluateAll((images) =>
            images.every(
              (image) =>
                image.src === document.querySelector("#unlock strong img").src,
            ),
          ),
      );
      console.log("Completed", project);
    }
    const save = await p.evaluate(() => JSON.parse(localStorage.galigoJourney));
    assert.deepEqual(save.colors, [1, 1, 1, 1]);
    assert.equal(save.step, 0);
    assert.equal(save.weather, 1);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
