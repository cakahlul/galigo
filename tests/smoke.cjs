const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  const p = await b.newPage({
    viewport: { width: 1080, height: 810 },
    hasTouch: true,
  });
  p.on("pageerror", console.error);
  await p.goto("http://localhost:4173");
  await p.waitForSelector("nav img", { timeout: 8000 });
  await p.waitForTimeout(400);
  for (let i = 0; i < 5; i++) {
    await p.locator("nav button").nth(i).tap();
    await p.tap("#action");
    await p.waitForFunction(
      () => document.querySelector("output").textContent.length > 0,
      null,
      { timeout: 6000 },
    );
    await p.evaluate(() => (document.querySelector("output").textContent = ""));
  }
  await p.tap("#music");
  await p.reload();
  await p.waitForSelector("nav button:nth-child(5)[aria-pressed=true]", {
    timeout: 4000,
  });
  await p.waitForSelector("#music[aria-pressed=false]", { timeout: 4000 });
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
