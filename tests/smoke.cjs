const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  const p = await b.newPage({
    viewport: { width: 1080, height: 810 },
    hasTouch: true,
  });
  p.on("pageerror", (error) => {
    throw error;
  });
  await p.goto("http://localhost:4173");
  await p.waitForSelector("nav img", { timeout: 25000 });
  await p.waitForTimeout(400);
  for (let i = 0; i < 5; i++) {
    await p.locator("nav button").nth(i).tap();
    if (i === 0) {
      await p.mouse.move(500, 400);
      await p.mouse.down();
      await p.mouse.move(300, 400);
      await p.mouse.up();
    } else await p.tap("#action");
    await p.locator("#stars img.won").nth(i).waitFor();
    console.log("Passed vehicle", i + 1);
  }
  await p.tap("#horn");
  await p.tap("#music");
  await p.reload();
  await p.waitForSelector("nav button:nth-child(5)[aria-pressed=true]", {
    timeout: 25000,
  });
  await p.waitForSelector("#music[aria-pressed=false]", { timeout: 25000 });
  require("node:assert/strict").equal(
    await p.locator("#stars .won").count(),
    5,
  );
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
