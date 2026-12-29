// The dates are test cases only. Avoid real birth information in public reports.
const assert = require("node:assert/strict");
const { chromium, webkit } = require("playwright-core");
const canonical = "https://myronlou.github.io/zodiac-project/";
const base = process.argv.includes("--public")
  ? canonical
  : "http://127.0.0.1:4173/zodiac-project/";
const engine = process.env.WEBKIT ? webkit : chromium;
(async () => {
  const b = await engine.launch(
    engine === webkit
      ? { executablePath: process.env.WEBKIT_PATH }
      : { channel: "chrome" },
  );
  try {
    const p = await b.newPage({
      viewport: { width: 375, height: 840 },
      isMobile: true,
      hasTouch: true,
      locale: "zh-HK",
      timezoneId: "America/Toronto",
    });
    const requests = [],
      errors = [];
    p.on("request", (req) => requests.push(req.url()));
    p.on("pageerror", (error) => errors.push(error.message));
    const response = await p.goto(base, {
      waitUntil: "networkidle",
      timeout: 45000,
    });
    assert.equal(response.status(), 200);
    assert.equal(await p.locator("html").getAttribute("lang"), "zh-Hant");
    assert.equal(
      await p.locator("link[rel=canonical]").getAttribute("href"),
      canonical,
    );
    assert.equal(
      await p.locator('meta[property="og:url"]').getAttribute("content"),
      canonical,
    );
    assert.equal(
      await p.locator('meta[property="og:title"]').getAttribute("content"),
      await p.title(),
    );
    assert.match(await p.locator("h1").innerText(), /免費星座命盤/);
    assert.equal(
      await p.getByRole("link", { name: /姊妹網站/ }).getAttribute("href"),
      "https://myronlou.github.io/bazi-project/",
    );
    assert(
      requests.every((x) => x.startsWith(base)),
      "Expected local assets",
    );
    const count = requests.length;
    p.setDefaultTimeout(5000);
    const fill = async (date, time, city) => {
      await p.fill("#date", date);
      await p.fill("#time", time);
      if (city !== undefined) await p.fill("#city", city);
      await p.tap(".primary");
    };
    const both = async (a, d) => {
      assert.equal(await p.innerText("#asc"), a + "座");
      assert.equal(await p.innerText("#dsc"), d + "座");
    };
    async function fresh() {
      assert.equal(await p.inputValue("#city"), "香港");
      assert.equal(await p.inputValue("#time"), "");
      assert.equal(await p.inputValue("#date"), "");
      assert(!(await p.isChecked("#unknown")));
    }
    await fresh();
    await fill("01012000", "1200");
    await both("白羊", "天秤");
    assert.equal(await p.innerText("#sun"), "摩羯座");
    assert.equal(await p.innerText("#moon"), "天蠍座");
    await p.tap('.reading-links a[href="#axisText"]');
    assert.equal(
      await p.getAttribute(".reading-links [aria-current]", "href"),
      "#axisText",
    );
    await p.tap('.reading-links a[href="#aspects"]');
    assert(await p.isVisible("#aspects p"));
    await p.click("#again");
    await fresh();
    await p.check("#unknown");
    await p.fill("#date", "06041993");
    await p.tap(".primary");
    assert.equal(await p.innerText("#moon"), "天秤座");
    assert.equal(await p.innerText("#asc"), "未能判定");
    assert.equal(await p.innerText("#dsc"), "未能判定");
    await p.click("#back");
    assert(await p.isChecked("#unknown"));
    assert.equal(await p.inputValue("#city"), "香港");
    await p.uncheck("#unknown");
    await p.tap("#cityOpen");
    await p.getByRole("option", { name: /Toronto/ }).tap();
    await fill("05041993", "0000");
    await both("射手", "雙子");
    await p.click("#back");
    assert.equal(await p.inputValue("#city"), "多倫多");
    await fill("03112024", "0130");
    assert(await p.isVisible("#occurrence"));
    await p.selectOption("#occurrence", "1");
    await p.tap(".primary");
    await both("處女", "雙魚");
    await p.click("#again");
    await fresh();
    await fill("13051979", "0345");
    assert.match(await p.innerText("#error"), /不存在/);
    assert(!(await p.isVisible("#result")));
    for (const [occ, a, d] of [
      ["0", "獅子", "水瓶"],
      ["1", "處女", "雙魚"],
    ]) {
      await fill("21101979", "0245");
      assert(await p.isVisible("#occurrence"));
      assert.equal(await p.inputValue("#occurrence"), "");
      assert(!(await p.isVisible("#result")));
      await p.selectOption("#occurrence", occ);
      await p.tap(".primary");
      await both(a, d);
      await p.click("#again");
    }
    await fill("20032024", "", "");
    assert.equal(await p.locator(".snapshot").count(), 2);
    assert.equal(await p.innerText("#asc"), "未能判定");
    assert.equal(await p.locator("#aspects").count(), 0);
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    assert.equal(p.url(), base);
    assert.deepEqual(requests.slice(count), []);
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      base,
      await p.title(),
      "Passed canonical, sister site, Hong Kong default, unknown time, Toronto, edit, reset, navigation, Hong Kong gap and both folds, date-only cusp and no new requests.",
    );
  } finally {
    await b.close();
  }
})();
