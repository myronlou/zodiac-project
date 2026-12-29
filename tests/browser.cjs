const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const { axes, relating } = await import("../site/axis.mjs");
  const { signs, blend } = await import("../site/words.mjs");
  const { profiles } = await import("../site/profiles.mjs");
  const names =
    "白羊 金牛 雙子 巨蟹 獅子 處女 天秤 天蠍 射手 摩羯 水瓶 雙魚".split(" ");
  const base = "http://127.0.0.1:4173/zodiac-project/";
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const [width, locale, timezoneId] of [
      [320, "zh-HK", "Asia/Hong_Kong"],
      [375, "en-US", "America/Toronto"],
      [768, "en-GB", "Asia/Hong_Kong"],
      [1280, "en-US", "Asia/Hong_Kong"],
      [1280, "en-GB", "America/Toronto"],
      [375, "zh-HK", "America/Toronto"],
    ]) {
      const p = await b.newPage({
        locale,
        timezoneId,
        hasTouch: true,
        viewport: { width, height: 840 },
      });
      p.setDefaultTimeout(3000);
      const requests = [],
        errors = [];
      p.on("pageerror", (e) => {
        errors.push(e.message);
        console.log(e.message);
      });
      p.on("request", (r) => requests.push(r.url()));
      await p.goto(base);
      await p.evaluate(
        require("fs").readFileSync(
          require.resolve("axe-core/axe.min.js"),
          "utf8",
        ),
      );
      async function check(name) {
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          name + " overflow",
        );
        const violations = await p.evaluate(async () =>
          (await axe.run()).violations.map((v) => [
            v.id,
            v.nodes.map((n) => n.target.join()),
          ]),
        );
        assert.deepEqual(violations, [], name);
        if (process.env.SCREENSHOTS)
          await p.screenshot({
            path: process.env.SCREENSHOTS + "/" + name + width + ".png",
          });
      }
      await check("home");
      const before = requests.length;
      const date = p.locator("#date"),
        submit = p.locator("form>.primary"),
        back = () => p.click("#back");
      const city = p.locator("#city"),
        time = p.locator("#time"),
        unknown = p.locator("#unknown"),
        manual = p.locator("#manual");
      const signOf = async (id) => {
        const value = await p.innerText("#" + id);
        return names.find((name) => value.includes(name)) ?? value;
      };
      async function summary(suns, firstScreen = true) {
        const blocks = p.locator("#portrait .snapshot");
        assert.equal(await blocks.count(), suns.length);
        for (const [k, i] of suns.entries()) {
          const block = blocks.nth(k);
          const text = await block.innerText();
          assert(text.includes(signs[i].intro));
          assert.equal(await block.locator("dt").nth(0).innerText(), "優點");
          assert.equal(await block.locator("dt").nth(1).innerText(), "缺點");
          for (const [index, role] of ["good", "bad"].entries()) {
            const dd = block.locator("dd").nth(index);
            assert(await dd.isVisible());
            assert.equal(await dd.innerText(), signs[i][role]);
            if (firstScreen && k === 0) {
              const box = await dd.boundingBox();
              assert(
                box.y >= 0 && box.y + box.height <= 840,
                role + " not fully visible " + JSON.stringify(box),
              );
            }
          }
          const essay = await p.locator(".essay").nth(k).innerText();
          assert(
            essay.includes(profiles[i][0]) && essay.includes(profiles[i][1]),
          );
        }
      }
      async function angles(expected) {
        assert.equal(await p.locator("#known,#role,#result select").count(), 0);
        assert(await p.isVisible("#chart"));
        for (const id of ["sun", "moon", "asc", "dsc"])
          assert(await p.isVisible("#" + id), id);
        if (expected === undefined) {
          assert.equal(await p.locator(".relating").count(), 0);
          for (const id of ["asc", "dsc"])
            assert.match(await signOf(id), /未能判定/);
        } else {
          assert.equal(await signOf("asc"), names[expected]);
          assert.equal(await signOf("dsc"), names[(expected + 6) % 12]);
          const axis = await p.innerText("#axisText");
          const m = names.indexOf(await signOf("moon"));
          const s = names.indexOf(await signOf("sun"));
          assert.equal(
            await p.innerText(".relating dd"),
            relating(expected, m, (expected + 6) % 12),
          );
          assert.equal(await p.innerText(".blend"), blend(s, m));
          assert(
            axis.includes(axes[expected][3]) &&
              axis.includes(axes[expected][4]),
          );
          assert((await p.innerText("#planets")).includes(signs[m].moon));
          assert(
            axis.includes(axes[expected][1]) &&
              axis.includes(axes[expected][2]),
            "Expected matching direction-specific axis text",
          );
        }
        assert(
          !/undefined|NaN|手動選擇上升|手動選擇下降/.test(
            await p.innerText("#result"),
          ),
        );
        assert.equal(p.url(), base);
      }
      async function reset() {
        await p.click("#again");
        for (const id of ["date", "time", "zone", "lat", "lon"]) {
          const field = p.locator("#" + id);
          if (await field.count())
            assert.equal(await field.inputValue(), "", id);
        }
        assert.equal(await city.inputValue(), "香港");
        assert(!(await manual.isChecked()) && !(await unknown.isChecked()));
        assert(!(await p.isVisible("#result")));
      }
      assert(
        requests.every((url) => url.startsWith(base)),
        "Assets must be local",
      );
      assert((await time.isVisible()) && (await city.isVisible()));
      assert.equal(await time.inputValue(), "");
      assert.equal(await city.inputValue(), "香港");
      await city.fill("");
      assert.equal(await submit.count(), 1);
      assert.equal(await p.locator("#known,#role").count(), 0);
      for (const x of [
        "",
        "05/0",
        "29/02/1900",
        "29/02/2023",
        "31/04/2001",
        "00/12/2000",
        "05/13/2000",
        "04/05/2100",
      ]) {
        await date.fill(x);
        await submit.tap();
        assert(await p.innerText("#error"), x);
        assert(!(await p.isVisible("#result")));
      }
      await date.fill("");
      await date.pressSequentially("05041993");
      assert.equal(await date.inputValue(), "05/04/1993");
      await date.press("Enter");
      assert.equal(await signOf("sun"), "白羊");
      assert.match(await signOf("moon"), /未能判定/);
      assert.equal(
        await p.evaluate(() => document.activeElement.id),
        "heading",
      );
      assert((await p.innerText(".essay")).length > 450);
      await angles();
      await summary([0]);
      await check("reading");
      await back();
      assert(!(await p.isVisible("#result")));
      await date.pressSequentially("04/05/1993");
      await submit.click();
      assert.equal(await signOf("sun"), "金牛");
      await summary([1]);
      assert(!(await p.innerText("#portrait")).includes(signs[0].bad));
      await angles();
      await back();
      await date.fill("05/04/");
      await date.press("Backspace");
      await date.pressSequentially("1993");
      assert.equal(await date.inputValue(), "05/04/1993");
      await date.evaluate((el) => el.setSelectionRange(3, 5));
      await date.pressSequentially("06");
      assert.equal(await date.inputValue(), "05/06/1993");
      for (const x of [
        "０５／０４／１９９３",
        "1993年4月5日",
        "1993-04-05",
        "5/4/1993",
      ]) {
        await date.fill(x);
        await submit.click();
        assert.equal(await signOf("sun"), "白羊");
        await back();
      }
      for (const pasted of [
        "05041993",
        "05/04/1993",
        "1993-04-05",
        "１９９３年４月５日",
      ]) {
        await date.evaluate((input, text) => {
          input.select();
          const data = new DataTransfer();
          data.setData("text/plain", text);
          input.dispatchEvent(
            new ClipboardEvent("paste", {
              clipboardData: data,
              bubbles: true,
              cancelable: true,
            }),
          );
        }, pasted);
        assert.equal(await date.inputValue(), "05/04/1993");
      }
      await date.fill("29022000");
      await p.evaluate(() => {
        const native = HTMLInputElement.prototype.showPicker;
        HTMLInputElement.prototype.showPicker = function () {
          native.call(this);
          window.picked = true;
        };
      });
      await p.click("#picker");
      assert(await p.evaluate(() => window.picked));
      await p.keyboard.press("Escape");
      await p.locator("#calendar").fill("2024-03-20");
      assert.equal(await date.inputValue(), "20/03/2024");
      await submit.click();
      assert.equal(await p.locator(".essay").count(), 2);
      await angles();
      assert(!/\d+\.\d+°/.test(await p.innerText("#chart")));
      await summary([11, 0]);
      assert(
        (await p.innerText("#portrait")).includes("兩份解讀只適用其中一份"),
      );
      await check("cusp");
      await back();

      // A known location narrows the civil day, never supplies a clock time.
      await city.fill("香港");
      await time.fill("12:00");
      await unknown.check();
      assert(await time.isDisabled());
      await submit.click();
      await angles();
      assert.equal(await p.locator(".essay").count(), 2);
      assert.match(
        await p.innerText("#planets"),
        /兩組候選不能隨意配搭.*若月亮在巨蟹座.*若月亮在獅子座/s,
      );
      assert.equal(await p.locator(".blend,#aspects").count(), 0);
      for (const cell of ["#sun", "#moon"]) {
        assert(
          await p.locator(cell).evaluate((el) => {
            const text = el.firstChild;
            return Array.from(text.data.matchAll(/[^ ]{2}座/g)).every(
              (match) => {
                const range = new Range();
                range.setStart(text, match.index);
                range.setEnd(text, match.index + 3);
                return range.getClientRects().length === 1;
              },
            );
          }),
          "Split sign in chart",
        );
      }
      await check("both-cusps");
      await back();
      await date.fill("06/04/1993");
      await submit.click();
      await angles();
      await summary([0]);
      assert.equal(await p.innerText(".blend"), blend(0, 6));
      assert.equal(await p.locator("#aspects").count(), 0);
      await back();
      await unknown.uncheck();
      assert(await time.isEnabled());
      await date.fill("05/04/1993");
      await time.fill("12:00");
      await city.fill("invalid-city-example");
      await city.press("Tab");
      await submit.click();
      assert(await p.innerText("#error"));
      assert(!(await p.isVisible("#result")));
      await city.fill("Hong K");
      await city.press("ArrowDown");
      assert.equal(
        await city.getAttribute("aria-activedescendant"),
        "city-option-0",
      );
      await city.press("Escape");
      assert.equal(await city.getAttribute("aria-expanded"), "false");
      await city.press("ArrowDown");

      await p
        .locator("#options [role=option]")
        .filter({ hasText: "香港" })
        .first()
        .tap();
      await submit.click();

      // Same UTC instant, independent Swiss Ephemeris references for Hong Kong
      // and Toronto on 1993-04-05 at 04:00Z. Toronto was already on EDT.
      // GeoNames city centres give 106.04604° and 244.52043° respectively.
      await angles(3);
      assert.equal(await signOf("sun"), "白羊");
      assert.equal(await signOf("moon"), "處女");
      await summary([0]);
      await check("full");
      await p.click("#aspects > summary");
      assert((await p.innerText("#aspects")).includes("生活例子"));
      assert(!/undefined|NaN/.test(await p.innerText("#aspects")));
      assert.match(
        await p.innerText("#aspects"),
        /月亮與火星.*跑一轉.*水星與火星.*新人容易跟上/s,
      );
      await p.click('.reading-links a[href="#axisText"]');
      assert.equal(
        await p.evaluate(() => document.activeElement.id),
        "axisText",
      );
      if (process.env.SCREENSHOTS)
        await p.screenshot({
          path: process.env.SCREENSHOTS + "/axis" + width + ".png",
        });
      await p.click('.reading-links a[href="#planets"]');
      assert.equal(
        await p.evaluate(() => document.activeElement.id),
        "planets",
      );
      if (process.env.SCREENSHOTS)
        await p.screenshot({
          path: process.env.SCREENSHOTS + "/daily" + width + ".png",
        });
      await p.click("#chart .section-title a");
      assert(await p.isVisible(".takeaways"));
      await check("expanded");
      await p.click("#chart > summary");
      assert(!(await p.isVisible("#asc")));
      await summary([0], false);
      await p.click('.reading-links a[href="#chart"]');
      assert(await p.isVisible("#asc"));
      await back();
      await city.fill("Toronto");
      await time.fill("00:00");
      await submit.click();
      await angles(8);
      assert.equal(await signOf("sun"), "白羊");
      assert.equal(await signOf("moon"), "處女");
      await back();
      await date.fill("10/03/2024");
      await time.fill("02:30");
      await submit.click();
      assert.match(await p.innerText("#error"), /不存在|跳過/);
      assert(!(await p.isVisible("#result")));
      await date.fill("03/11/2024");
      await time.fill("01:30");
      await submit.click();
      assert(await p.isVisible("#occurrence"));
      assert(!(await p.isVisible("#result")));
      for (const [occurrence, index] of [
        ["0", 4],
        ["1", 5],
      ]) {
        await p.selectOption("#occurrence", occurrence);
        await submit.click();
        await angles(index);
        await back();
        if (occurrence === "0" && !(await p.isVisible("#occurrence")))
          await submit.click();
      }
      await date.fill("01/01/2000");
      assert(!(await p.isVisible("#occurrence")));
      await time.fill("12:00");
      await manual.check();
      await p.fill("#zone", "UTC");
      await p.fill("#lat", "0");
      await p.fill("#lon", "0");
      await submit.click();
      await angles(0);
      await check("manual");
      if (width === 320 || width === 1280) {
        // Swiss houses(julday(2000,1,1,h),0,0)[1][0] at selected UT hours.
        // This order is specific to these coordinates and date.
        for (const [hour, index] of [
          [0, 6],
          [2, 7],
          [4, 8],
          [6, 9],
          [8, 10],
          [10, 11],
          [14, 1],
          [16, 2],
          [18, 3],
          [20, 4],
          [22, 5],
        ]) {
          await back();
          await time.fill(String(hour).padStart(2, "0") + ":00");
          await submit.click();
          await angles(index);
        }
      }
      // A minute near the eastern horizon crossing changes both signs.
      await back();
      await p.fill("#zone", "Asia/Hong_Kong");
      await p.fill("#lat", "22.32");
      await p.fill("#lon", "114.17");
      await time.fill("11:42");
      await submit.click();
      await angles(11);
      assert.match(
        await p.innerText("#chart"),
        /早五分鐘上升在雙魚座，晚五分鐘在白羊座/,
      );
      await back();
      await time.fill("1143");
      await submit.click();
      await angles(0);
      await back();
      await p.fill("#lat", "66");
      await submit.click();
      await angles();
      assert.match(await p.innerText("#chart"), /66°/);
      await back();
      await p.fill("#lat", "");
      await submit.click();
      assert.match(await p.innerText("#error"), /座標/);
      await p.fill("#lon", "");
      await submit.click();
      await angles();
      assert.doesNotMatch(await signOf("moon"), /未能判定/);
      await reset();
      await city.fill("");
      await date.fill("05041993");
      await submit.click();
      await angles();
      assert.match(await signOf("moon"), /未能判定/);
      assert(!/\d+\.\d+°/.test(await p.innerText("#chart")));
      await reset();
      if (width === 320 || width === 1280) {
        const browse = p.locator("#browse button");
        assert.equal(await browse.count(), 12);
        const disclosure = p.locator("#catalog > summary");
        for (let i = 0; i < 12; i++) {
          if (!(await browse.nth(i).isVisible())) await disclosure.click();
          await browse.nth(i).click();
          await summary([i]);
          if (i === 6) await check("libra");
          const reading = await p.innerText(".essay");
          assert(reading.length > 450 && reading.includes(names[i]));
          assert(!/undefined|NaN/.test(reading));
          assert(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
          await back();
        }
      }
      assert.deepEqual(requests.slice(before), []);
      assert.deepEqual(errors, []);
      console.log("Passed", width, locale, timezoneId);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
