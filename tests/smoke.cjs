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
  await p.tap("#city");
  const wait = (selector) => p.waitForSelector(selector, { timeout: 40000 });
  const snap = async (name) => {
    if (process.env.SHOTS)
      await p.screenshot({ path: "/tmp/" + name + ".png" });
  };
  await wait("#cards .here");
  const { journey } = await import("../journey.js");
  const { story, stars } = journey(first);
  assert.equal(await p.locator("#cards button").count(), 9);
  const ratings = await p.locator("#cards img").evaluateAll((icons) => {
    const star = document.querySelector("#unlock strong img").src;
    return icons.map((icon) => icon.src === star);
  });
  assert.equal(ratings.length, 27);
  assert.equal(ratings.filter(Boolean).length, 3 * story + stars);
  await p.tap("#free");
  await p.tap("#tools button:nth-child(4)");
  await p.tap("canvas", { position: { x: 320, y: 240 } });
  await p.tap("#back");
  await wait("body.landing");
  await snap("landing" + first);
  const hintPoint = async () => {
    await wait("#hand");
    return p
      .locator("#hand")
      .evaluate(({ style }) => [parseFloat(style.left), parseFloat(style.top)]);
  };
  await p.tap(first ? "#continue" : "#fresh");
  for (let i = first; i < end; i++) {
    if (i < 20 || i === first) {
      await wait("body.explore");
      assert.equal(await p.locator("nav button:enabled").count(), 1);
      await p.touchscreen.tap(...(await hintPoint()));
      await wait("body.drive");
      const [x, y] = await hintPoint();
      await snap("drive" + i);
      await p.mouse.move(x, y);
      await p.mouse.down();
      assert.equal(await p.locator("#hand").isVisible(), false);
      await p.mouse.move(x + 150, y);
      await wait("body.work");
      await p.mouse.up();
    }
    await wait('body.work[data-step="' + i + '"]');
    const [x, y] = await hintPoint();
    await snap("job" + i);
    const v = journey(i).job;
    const X = x + [-220, 0, 220, 210, 0][v];
    const Y = y + [0, -210, 0, 0, 210][v];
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
    await p.tap("#city");
    await p.tap("#continue");
    await wait('body.explore[data-step="' + end + '"]');
  }
  await p.waitForFunction(() => window.spoken > 0);
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
