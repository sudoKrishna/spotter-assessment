const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    const page = await browser.newPage({
      viewport: { width: 1600, height: 1000 },
    });
    page.on("pageerror", console.error);
    await page.goto("http://127.0.0.1:8000");
    let i = 0;
    async function snap() {
      await page.waitForTimeout(2400);
      await page.screenshot({ path: "/tmp/haul" + i++ + ".png" });
    }
    await snap();
    await page.locator(".primary").click();
    await page.getByText("Forecast at ETA").waitFor({ timeout: 90000 });
    await snap();
    for (let n of [1, 2, 0]) {
      await page.locator(".card").nth(n).click();
      await snap();
    }
    await page.locator("summary").click();
    await page.locator(".point").nth(5).scrollIntoViewIfNeeded();
    await snap();
    await page.locator(".point").nth(5).click();
    await snap();
    await page.getByTitle("Fit routes").click();
    await page.locator("aside").evaluate((el) => (el.scrollTop = 0));
    for (let n of [12, 24, 48]) {
      await page.locator("input[type=range]").fill(String(n));
      await snap();
    }
  } finally {
    await browser.close();
  }
})();
