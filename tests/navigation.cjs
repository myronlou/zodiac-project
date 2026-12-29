const assert = require("node:assert/strict");
const { chromium, webkit } = require("playwright-core");
const base = "http://127.0.0.1:4173/zodiac-project/";
const engine = process.env.WEBKIT ? webkit : chromium;
const chart = [
  "chart",
  "reading-title",
  "axisText",
  "planets",
  "deep",
  "aspects",
];
const birthday = ["chart", "reading-title", "axisText", "deep"];
const catalog = ["reading-title", "deep", "axisText"];

(async () => {
  const browser = await engine.launch(
    engine === webkit
      ? { executablePath: process.env.WEBKIT_PATH }
      : { channel: "chrome" },
  );
  try {
    for (const width of [320, 375, 768, 1280]) {
      const page = await browser.newPage({
        viewport: { width, height: 840 },
        locale: "zh-HK",
        timezoneId: "Asia/Hong_Kong",
        hasTouch: width <= 375,
        isMobile: width <= 375,
      });
      page.setDefaultTimeout(3500);
      const errors = [],
        requests = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("request", (r) => requests.push(r.url()));
      await page.goto(base, { waitUntil: "networkidle", timeout: 10000 });
      assert(requests.every((url) => url.startsWith(base)));
      const initial = requests.length;
      const settle = () =>
        page.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => resolve()),
              ),
            ),
        );
      async function verify(id, focus = true) {
        await settle();
        const state = await page.evaluate((id) => {
          const bar = document.querySelector(".reading-links"),
            target = document.getElementById(id);
          const head = target.querySelector("summary,h3") || target;
          const box = head.getBoundingClientRect(),
            nav = bar.getBoundingClientRect();
          return {
            active: Array.from(
              bar.querySelectorAll("[aria-current=location]"),
              (a) => a.hash,
            ),
            underlined: getComputedStyle(
              bar.querySelector("[aria-current]"),
              "::after",
            ).borderBottomWidth,
            top: box.top,
            bottom: box.bottom,
            barBottom: nav.bottom,
            focus: document.activeElement.id,
            overflow: document.documentElement.scrollWidth > innerWidth,
          };
        }, id);
        const msg = JSON.stringify({ id, width, state });
        assert.deepEqual(state.active, ["#" + id], msg);
        assert.equal(state.underlined, "3px", msg);
        if (focus) assert.equal(state.focus, id, msg);
        assert(state.top >= state.barBottom - 1 && state.bottom <= 840, msg);
        assert(!state.overflow, msg);
        assert.equal(page.url(), base);
      }
      async function click(id, keyboard = false) {
        const item = page.locator(`.reading-links a[href="#${id}"]`);
        if (keyboard) await item.press("Enter");
        else if (width <= 375) await item.tap();
        else await item.click();
        await verify(id);
      }
      async function exercise(ids) {
        await settle();
        const nav = page.locator(".reading-links a");
        const items = await nav.evaluateAll((links) =>
          links.map((a) => ({
            id: a.hash.slice(1),
            w: a.offsetWidth,
            h: a.offsetHeight,
            y: a.offsetTop,
          })),
        );
        assert.deepEqual(
          items.map((i) => i.id),
          ids,
        );
        assert(
          items.every((i) => i.w >= 44 && i.h >= 44 && i.y === items[0].y),
          JSON.stringify(items),
        );
        await verify(ids[0], false);
        for (const id of ids) await click(id);
        if (ids.includes("aspects")) assert(await page.isVisible("#aspects p"));
        // Scroll back via the page rather than using the index.
        for (const id of ids.slice(0, -1).reverse()) {
          await page.evaluate((id) => {
            const target = document.getElementById(id);
            window.scrollBy(
              0,
              target.getBoundingClientRect().top -
                document.querySelector(".reading-links").offsetHeight -
                8,
            );
          }, id);
          await verify(id, false);
        }
        await click("deep", true);
        await click(ids[0], true);
      }
      async function clear() {
        await page.click("#again");
        await settle();
        assert.equal(
          await page.locator(".reading-links,[aria-current]").count(),
          0,
        );
        assert.equal(
          await page.evaluate(() =>
            document.documentElement.style.getPropertyValue("--index-height"),
          ),
          "",
        );
      }
      await page.fill("#date", "05041993");
      await page.fill("#time", "1200");
      assert.equal(await page.inputValue("#city"), "香港");
      await page.click(".primary");
      await exercise(chart);
      await page.click("#chart > summary");
      await click("chart");
      assert(await page.isVisible("#sun"));
      await clear();
      assert.equal(await page.inputValue("#city"), "香港");
      await page.fill("#city", "");
      await page.fill("#date", "05041993");
      await page.click(".primary");
      await exercise(birthday);
      await page.click("#back");
      await page.fill("#city", "香港");
      await page.check("#unknown");
      await page.click(".primary");
      await exercise(chart.slice(0, -1));
      await clear();
      await page.click("#catalog summary");
      await page.locator("#browse button").nth(6).click();
      await exercise(catalog);
      await clear();
      assert.deepEqual(errors, []);
      assert.deepEqual(requests.slice(initial), []);
      console.log(
        engine.name(),
        width,
        "Passed full, birthday, local day, browse, reset, scroll, focus, keyboard, visibility and network checks",
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
