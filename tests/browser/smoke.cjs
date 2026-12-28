const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ["--no-sandbox"],
  });
  try {
    const page = await browser.newPage();
    page.on("pageerror", (e) => {
      console.error(e);
      process.exitCode = 1;
    });
    await page.route("**/*", async (route) => {
      const u = new URL(route.request().url());
      if (u.hostname !== "127.0.0.1") return route.abort();
      if (u.pathname === "/api")
        return route.fulfill({
          contentType: "application/json",
          body: require("child_process").execFileSync(".venv/bin/python", [
            "-c",
            "import backend.wsgi,sys;from django.test import Client;sys.stdout.buffer.write(Client().get(sys.argv[1]).content)",
            u.pathname + u.search,
          ]),
        });
      return route.fulfill({
        path: "dist" + (u.pathname === "/" ? "/index.html" : u.pathname),
      });
    });
    await page.goto("http://127.0.0.1:8000", { waitUntil: "domcontentloaded" });
    await page.locator(".card").nth(1).click({ timeout: 5000 });
    await page.locator("summary").click();
    await page.getByLabel("Play", { exact: true }).click();
    await page.waitForTimeout(850);
    console.log(
      await page.locator(".card").allTextContents(),
      await page.locator("input[type=range]").inputValue(),
    );
    await page.setViewportSize({ width: 390, height: 844 });
    console.log(await page.evaluate(() => document.body.scrollWidth));
  } finally {
    await browser.close();
  }
})();
