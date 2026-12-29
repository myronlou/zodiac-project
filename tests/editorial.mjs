import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { signs, blend } from "../site/words.mjs";
import { profiles, headings } from "../site/profiles.mjs";
import { axes, opposite, relating } from "../site/axis.mjs";
import { kinds, aspectText } from "../site/aspects.mjs";
globalThis.Astronomy = createRequire(import.meta.url)("../site/astronomy.js");
const { positions, sign, angles, aspect, daySigns, worldwideSun, localTimes } =
  await import("../site/chart.mjs");
const { reading, general } = await import("../site/reading.mjs");
const ids = signs.map((_, i) => i);
const noForecast =
  /運勢|桃花運|幸運|明年|流年|今年|配對|速配|命中注定|註定|最佳伴侶|靈魂伴侶|百分百|健康運|財運|你可能會|可嘗試|undefined|NaN|\[object Object\]/;
const weaknesses = [
  "急躁",
  "固執",
  "三分鐘熱度",
  "多心",
  "愛面子",
  "挑剔",
  "優柔寡斷",
  "多疑",
  "欠分寸",
  "控制欲",
  "固執己見",
  "怕拒絕人",
];
const roles = ["moon", "mercury", "venus", "mars"];
const assertUnique = (entries) =>
  assert.equal(
    new Set(entries).size,
    entries.length,
    entries.find((v, i) => entries.indexOf(v) !== i),
  );
function summary(html, suns) {
  assert.doesNotMatch(html, noForecast);
  assert.equal(html.split('class="snapshot"').length - 1, suns.length);
  assert.equal(html.split('class="essay"').length - 1, suns.length);
  assert.equal(html.split("以下是傳統占星").length - 1, 1);
  for (const i of suns) {
    const s = signs[i];
    assert(html.includes(s.intro));
    assert(html.includes(`<dt>優點</dt><dd>${s.good}</dd>`));
    assert(html.includes(`<dt>缺點</dt><dd>${s.bad}</dd>`));
    assert(html.indexOf(s.good) < html.indexOf(profiles[i][0]));
    for (const row of profiles[i]) assert(html.includes(row));
    for (const heading of headings)
      assert(html.includes(`<h4>${heading}</h4>`));
  }
}
const aspectCases = new Map();
for (let i = 0; i < 5; i++)
  for (let j = i + 1; j < 5; j++)
    for (const [a] of kinds) {
      const possible =
        i === 0 && (j === 2 || j === 3)
          ? a === 0
          : i === 2 && j === 3
            ? a <= 60
            : true;
      const text = aspectText(i, j, a);
      if (!possible) {
        assert.equal(text, undefined);
        continue;
      }
      assert.equal(text, aspectText(j, i, a));
      assert(text.length >= 45);
      aspectCases.set([i, j, a].join("/"), text);
    }
assert.equal(aspectCases.size, 39);
// Compare authored sentences, excluding shared structural headings and the
// intentionally repeated clauses of a compositional reading.
const copy = [
  ...profiles.flat(),
  ...axes.flat(),
  ...signs.flatMap((s) => s.fields),
  ...aspectCases.values(),
  ...ids.flatMap((i) => [blend(i, i), blend(i, opposite(i))]),
];
assertUnique(copy);
assertUnique(
  copy.flatMap((t) => t.split(/[。！？]/)).filter((t) => t.length >= 10),
);
assert.doesNotMatch(copy.join(""), noForecast);
for (const i of ids) {
  const s = signs[i],
    p = profiles[i];
  assert(s.good.length >= 28 && s.bad.length >= 30);
  assert(s.bad.includes(weaknesses[i]));
  assert(Math.abs(s.good.length - s.bad.length) <= 16);
  assert(p[0].length >= 55 && p[1].length >= 55);
  assert(Math.abs(p[0].length - p[1].length) <= 30);
  for (const k of roles) assert(s[k].length >= 52);
  assert(
    axes[i][1].length >= 45 &&
      axes[i][2].length >= 40 &&
      axes[i][3].length >= 45,
  );
  summary(general(i), [i]);
  const html = reading([[i]], null, null, "沒有時分及地點");
  summary(html, [i]);
  assert.doesNotMatch(
    html,
    /class="blend"|class="relating"|id="aspects"|\d+\.\d+°/,
  );
  assert(html.includes("未能判定"));
  assert(!html.includes(s.moon));
}
const dayCases = [
  [worldwideSun("2024-03-20")],
  daySigns(localTimes("06/04/1993", "", "Asia/Hong_Kong")),
  daySigns(localTimes("20/03/2024", "", "Asia/Hong_Kong")),
  daySigns(localTimes("03/11/2024", "", "America/Toronto")),
  daySigns(localTimes("05/04/1993", "", "Asia/Hong_Kong")),
  [
    [11, 0],
    [4, 5],
  ], // independent boundaries, never a synthetic combined profile
];
for (const day of dayCases) {
  const html = reading(day, null, null, "時間不詳");
  summary(html, day[0]);
  assert.doesNotMatch(html, /class="relating"|id="aspects"|\d+\.\d+°/);
  assert.equal(html.includes("兩份解讀只適用其中一份"), day[0].length > 1);
  assert.equal(html.includes("以下兩項只適用其中一項"), day[1]?.length === 2);
  for (const i of day[1] ?? []) assert(html.includes(signs[i].moon));
  assert.equal(
    html.includes('class="blend"'),
    day[0].length === 1 && day[1]?.length === 1,
  );
}
const combinations = [],
  reactions = [];
let renders = 0;
for (const s of ids)
  for (const m of ids) {
    const scene = blend(s, m);
    assert(scene.length >= 55);
    combinations.push(scene);
    reactions.push(relating(s, m, opposite(s)));
    for (const a of ids) {
      const d = opposite(a);
      // Synthetic rendering matrix. Keep Mercury and Venus close to the Sun.
      const xs = [
        s * 30 + 15,
        m * 30 + 7,
        s * 30 + 8,
        s * 30 + 25,
        a * 30 + 6,
        a * 30 + 17,
        d * 30 + 17,
      ];
      const inputs = xs.map((x) => [sign(x)]);
      const html = reading(inputs, xs, "UTC");
      summary(html, [s]);
      assert(html.includes(scene) && html.includes(relating(a, m, d)));
      for (const section of axes[a]) assert(html.includes(section));
      for (const [index, role] of roles.entries())
        assert(html.includes(signs[inputs[index + 1][0]][role]));
      renders++;
    }
  }
assertUnique(combinations);
assertUnique(reactions);
assert.equal(renders, 1728);
// Separately check all ten pairs against calculated dates. All physically
// reachable aspect cases must occur in an actual render, including Mercury–Venus sextiles.
const seen = new Set();
const byRole = roles.map(() => new Set());
let actual = 0;
for (let day = 0; day < 2500; day++) {
  const t = Date.UTC(1997, 0, 1 + day, day % 24);
  const xs = positions(t).concat(
    angles(t, day % 2 ? 22.32 : -33.87, day % 2 ? 114.17 : 151.21),
  );
  const inputs = xs.map((x) => [sign(x)]);
  const html = reading(inputs, xs, "UTC");
  actual++;
  assert.doesNotMatch(html, noForecast);
  for (const [k, role] of roles.entries()) {
    const index = inputs[k + 1][0];
    byRole[k].add(index);
    assert(html.includes(signs[index][role]));
  }
  for (let i = 0; i < 5; i++)
    for (let j = i + 1; j < 5; j++) {
      const found = aspect(xs[i], xs[j]);
      if (!found) continue;
      const key = [i, j, found.target].join("/");
      assert(aspectCases.has(key) && html.includes(aspectCases.get(key)), key);
      seen.add(key);
    }
  if (seen.size === aspectCases.size && byRole.every((x) => x.size === 12))
    break;
}
assert.deepEqual(seen, new Set(aspectCases.keys()));
assert(byRole.every((x) => x.size === 12));
console.log({
  sun: 12,
  directedAxes: 12,
  roleReadings: 48,
  blends: combinations.length,
  interactions: reactions.length,
  syntheticRenders: renders,
  dayCases: dayCases.length,
  calculatedCharts: actual,
  aspectCases: seen.size,
});
