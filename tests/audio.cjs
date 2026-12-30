const assert = require("node:assert/strict");
const { webkit, chromium } = require("playwright");
(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch(
    process.env.WEBKIT ? {} : { args: ["--enable-unsafe-swiftshader"] },
  );
  try {
    const p = await browser.newPage({
      viewport: { width: 640, height: 480 },
      hasTouch: true,
    });
    p.on("pageerror", (err) => {
      throw err;
    });
    await p.addInitScript(() => {
      window.playback = [];
      const original = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer && this.buffer.duration > 0) {
          const kind = this.loop ? "music" : "speech";
          if (this.context.state === "running") window.playback.push(kind);
          else
            this.context.addEventListener(
              "statechange",
              () => {
                if (this.context.state === "running")
                  window.playback.push(kind);
              },
              { once: true },
            );
        }
        return original.apply(this, args);
      };
    });
    await p.goto(process.env.URL || "http://localhost:4173");
    await p.tap("#city");
    await p.tap("#fresh");
    await p.waitForFunction(
      () => playback.includes("speech") && playback.includes("music"),
    );
    assert.equal(await p.locator(".audio[aria-pressed=true]").count(), 2);
    await p.tap("#sound");
    await p.tap("#music");
    await p.reload();
    await p.tap("#city");
    await p.tap("#continue");
    await p.waitForTimeout(600);
    assert.deepEqual(await p.evaluate(() => playback), []);
    await p.tap("#sound");
    await p.waitForFunction(() => playback.includes("speech"));
    assert.deepEqual(await p.evaluate(() => playback), ["speech"]);
    await p.tap("#music");
    await p.waitForFunction(() => playback.includes("music"));
    console.log("First tap, saved mute and independent audio passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
