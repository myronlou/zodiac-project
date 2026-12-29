const { webkit } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const b = await webkit.launch({
    executablePath: process.env.WEBKIT_PATH,
    headless: true,
  });
  try {
    console.log("WebKit", b.version());
    for (const [width, isMobile] of [
      [375, true],
      [1280, false],
    ]) {
      const p = await b.newPage({
        viewport: { width, height: 840 },
        locale: "zh-HK",
        timezoneId: "America/Toronto",
        isMobile,
        hasTouch: isMobile,
      });
      p.setDefaultTimeout(4000);
      const errors = [],
        req = [];
      p.on("pageerror", (e) => {
        console.log(e.message);
        errors.push(e.message);
      });
      await p.goto("http://127.0.0.1:4173/zodiac-project/");
      p.on("request", (r) => req.push(r.url()));
      await p.locator("#date").pressSequentially("05041993");
      await p.locator("#time").pressSequentially("1200");
      assert.equal(await p.inputValue("#city"), "香港");
      await p.fill("#city", "Hong K");
      if (isMobile) await p.locator("#options [role=option]").first().tap();
      else {
        await p.press("#city", "ArrowDown");
        await p.press("#city", "Enter");
      }
      assert.equal(await p.inputValue("#city"), "香港");
      await p.click(".primary");
      assert.match(await p.innerText("#asc"), /巨蟹/);
      assert.match(
        await p.innerText("#portrait"),
        /優點.*敢出頭.*缺點.*急躁.*相處.*分擔/s,
      );
      assert.match(await p.innerText("#axisText"), /覆診/);
      assert.match(await p.innerText(".blend"), /航班取消/);
      assert.match(await p.innerText("#dsc"), /摩羯/);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.click("#back");
      await p.fill("#date", "03/11/2024");
      await p.fill("#city", "Toronto");
      await p.fill("#time", "01:30");
      await p.click(".primary");
      await p.selectOption("#occurrence", "1");
      await p.click(".primary");
      assert.match(await p.innerText("#asc"), /處女/);
      await p.click("#again");
      assert.equal(await p.inputValue("#city"), "香港");
      await p.fill("#city", "");
      await p.fill("#date", "20/03/2024");
      await p.click(".primary");
      assert.match(await p.innerText("#asc"), /未能判定/);
      assert.equal(await p.locator(".essay").count(), 2);
      assert.equal(await p.locator("#portrait .takeaways").count(), 2);
      assert.equal(await p.locator(".relating,.blend,#aspects").count(), 0);
      assert.match(await p.innerText("#portrait"), /怕拒絕人.*急躁/s);
      await p.click("#again");
      await p.fill("#date", "04101993");
      await p.click(".primary");
      assert.match(await p.innerText("#portrait"), /協調.*優柔寡斷/s);
      assert.equal(await p.locator("#portrait .takeaways").count(), 1);
      assert.match(await p.innerText(".essay"), /補位/);
      assert.deepEqual(errors, []);
      assert.deepEqual(req, []);
      console.log("Passed", width);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
