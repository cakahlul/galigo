const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await (process.env.WEBKIT ? webkit : chromium).launch(
    process.env.WEBKIT ? {} : { args: ["--enable-unsafe-swiftshader"] },
  );
  const p = await b.newPage({
    viewport: { width: 640, height: 480 },
    hasTouch: true,
  });
  p.on("pageerror", (e) => {
    throw e;
  });
  const first = Number(process.env.STEP || 0);
  const end = Number(process.env.END || 22);
  await p.addInitScript((step) => {
    if (step && !localStorage.galigoJourney)
      localStorage.galigoJourney = JSON.stringify({ step, started: true });
    window.spoken = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration > 0 && this.context.state === "running")
        window.spoken++;
      return start.apply(this, args);
    };
  }, first);
  await p.goto(process.env.URL || "http://localhost:4173");
  const wait = (selector) => p.waitForSelector(selector, { timeout: 40000 });
  const snap = async (name) => {
    if (process.env.SHOTS)
      await p.screenshot({ path: "/tmp/" + name + ".png" });
  };
  await wait("#cards .here");
  const { journey } = await import("../journey.js");
  const { story, stars } = journey(first);
  assert.equal(await p.locator("#cards button").count(), 9);
  assert.equal(
    await p.locator('#cards img[src="/star.svg"]').count(),
    3 * story + stars,
  );
  assert.equal(
    await p.locator('#cards img[src="/star-empty.svg"]').count(),
    27 - 3 * story - stars,
  );
  await p.tap("#free");
  await p.tap("#tools button:nth-child(4)");
  await p.tap("canvas", { position: { x: 320, y: 240 } });
  await p.tap("#back");
  await wait("body.landing");
  await snap("landing" + first);
  await wait("#hand");
  await snap("idle");
  assert.ok(
    await p.evaluate(() => {
      window.dispatchEvent(new PointerEvent("pointerdown"));
      return document.querySelector("#hand").hidden;
    }),
  );
  await p.tap(first ? "#continue" : "#fresh");
  for (let i = first; i < end; i++) {
    if (i < 20 || i === first) {
      await wait("body.explore");
      assert.equal(await p.locator("nav button:enabled").count(), 1);
      await p.tap("nav button:enabled");
      await wait("body.drive");
      await p.tap("canvas", { position: { x: 150, y: 260 } });
      assert.equal(
        await p.locator("#fill").evaluate((el) => el.style.width),
        "0%",
      );
      await p.mouse.move(150, 260);
      await p.mouse.down();
      await p.mouse.move(460, 260);
      await wait("body.work");
      await p.mouse.up();
    }
    await wait('body.work[data-step="' + i + '"]');
    await snap("job" + i);
    const v = journey(i).job;
    const [x, y, X, Y] = [
      [480, 250, 120, 250],
      [380, 360, 380, 100],
      [120, 300, 490, 300],
      [120, 220, 480, 220],
      [410, 90, 410, 370],
    ][v];
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(X, Y);
    if (v === 3) {
      for (let k = 0; k < 14; k++) {
        await p.waitForTimeout(1550);
        if ((await p.locator("body").getAttribute("data-step")) !== String(i))
          break;
        await p.mouse.move(k % 2 ? X : x, y);
      }
    }
    await p.mouse.up();
    await wait('body[data-step="' + (i + 1) + '"]');
    console.log("Complete", i + 1);
    if (i < 15 && i % 3 === 2) {
      await wait("dialog#unlock[open]");
      await p.tap("#next");
    }
  }
  if (end === 22) {
    await wait("#finish[open]");
    await snap("party");
    await p.tap("#newGame");
    await wait('body.explore[data-step="0"]');
  } else {
    await p.tap("#reset");
    await p.tap("#cancel");
    await p.reload();
    await p.tap("#continue");
    await wait('body.explore[data-step="' + end + '"]');
  }
  await p.waitForFunction(() => window.spoken > 0);
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
