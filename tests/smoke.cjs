const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await (process.env.WEBKIT ? webkit : chromium).launch(
    process.env.WEBKIT ? {} : { args: ["--enable-unsafe-swiftshader"] },
  );
  const p = await b.newPage({
    viewport: { width: 1080, height: 810 },
    hasTouch: true,
  });
  p.on("pageerror", (e) => {
    throw e;
  });
  p.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning")
      console.log(m.text().slice(0, 100));
  });
  await p.addInitScript(() => {
    window.spoken = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (
        this.buffer?.duration > 0 &&
        this.buffer.duration !== 2 &&
        this.context.state === "running"
      )
        window.spoken++;
      return start.apply(this, args);
    };
  });
  await p.goto(process.env.URL || "http://localhost:4173");
  await p.waitForSelector("nav img");
  await p.tap("canvas", { position: { x: 410, y: 411 } });
  await p.waitForFunction(() => window.spoken > 0);
  for (let i = 0; i < 5; i++) {
    if (i === 0) await p.tap("canvas", { position: { x: 310, y: 280 } });
    else await p.locator("nav button").nth(i).tap();
    await p.waitForSelector("body.work");
    for (let j = 0; j < 3; j++) {
      if (i === 0 && j === 0) {
        await p.mouse.move(500, 400);
        await p.mouse.down();
        await p.mouse.move(300, 400);
        await p.mouse.up();
      } else await p.tap("#action");
      if (j < 2) await p.locator("#steps .done").nth(j).waitFor();
    }
    await p.waitForSelector("#delivery");
    assert.equal(await p.locator("#stars .won").count(), i);
    await p.tap("#delivery");
    await p.locator("#stars .won").nth(i).waitFor();
    console.log("Delivered", i + 1);
  }
  assert.ok(await p.evaluate(() => window.spoken >= 10));
  await p.tap("#music");
  await p.reload();
  await p.waitForSelector("#music[aria-pressed=false]");
  assert.equal(await p.locator("#stars .won").count(), 5);
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
