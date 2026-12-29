import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { signs, blend } from "./site/words.mjs";
globalThis.Astronomy = createRequire(import.meta.url)("./site/astronomy.js");
const { sign, localTimes, daySigns, positions, angles, aspect } =
  await import("./site/chart.mjs");
const samples = [
  [
    "2000-01-01T12:00Z",
    0,
    0,
    [280.36892, 223.323775, 271.889275, 241.565798, 327.963313, 11.3739],
  ],
  [
    "1987-06-21T03:00Z",
    22.32,
    114.17,
    [89.237314, 31.509787, 106.810885, 72.056952, 110.028775, 159.680109],
  ],
  [
    "2024-11-03T06:30Z",
    43.65,
    -79.38,
    [221.329998, 240.598582, 240.648378, 259.831447, 119.688659, 157.798293],
  ],
  [
    "1955-09-23T17:00Z",
    -33.87,
    151.21,
    [179.89064, 265.075974, 205.623037, 185.929684, 167.374779, 121.764623],
  ],
];
for (const [iso, a, b, ref] of samples) {
  const t = Date.parse(iso);
  const [asc, dsc] = angles(t, a, b);
  const errors = [...positions(t), asc].map((x, i) => Math.abs(x - ref[i]));
  console.log(iso, Math.max(...errors));
  assert.ok(Math.max(...errors) < 0.01);
  assert.ok(Math.abs(Math.abs(dsc - asc) - 180) < 1e-8);
}
assert.equal(signs.length, 12);
for (const [i, s] of signs.entries()) {
  assert.equal(s.fields.length, 10);
  assert(s.fields.every(Boolean));
  assert.equal(sign(30 * i), i);
  assert.equal(sign(30 * i - 0.001), (i + 11) % 12);
  assert.equal(sign(positions(Date.UTC(2020, i + 3, 5))[0]), i);
  for (let j = 0; j < 12; j++) assert(!blend(i, j).includes("undefined"));
}
assert.notEqual(blend(0, 0), blend(0, 4));
assert.deepEqual(angles(0, 67, 0), []);
for (const deg of [0, 60, 90, 120, 180])
  assert.equal(aspect(358, deg + 2).target, deg);
assert.equal(aspect(0, 65), null);
const tor = (date, t) => localTimes(date, t, "America/Toronto");
assert.throws(() => tor("10/03/2024", "02:30"));
assert.deepEqual(
  tor("03/11/2024", "01:30").map((t) => new Date(t).getUTCHours()),
  [5, 6],
);
assert.equal(tor("10/03/2024").length, 1380);
assert.equal(tor("03/11/2024").length, 1500);
assert.throws(() => tor("29/02/1900"));
assert.equal(tor("29/02/2000").length, 1440);
assert.throws(() => localTimes("30/12/2011", "", "Pacific/Apia"));
assert.throws(() => localTimes("01/01/2000", "", "Bad/Zone"));
assert.equal(
  localTimes("01/01/2000", "00:00", "Asia/Kathmandu")[0],
  Date.parse("1999-12-31T18:15Z"),
);
assert.deepEqual(daySigns(localTimes("20/03/2024", "", "UTC"))[0], [11, 0]);
assert.equal(daySigns(tor("03/11/2024"))[1].length, 2);
for (const [h, i] of [
  ["03:00", 11],
  ["03:12", 0],
])
  assert.equal(sign(positions(Date.parse("2024-03-20T" + h + "Z"))[0]), i);
console.log("OK");
import { birthISO, formatDate } from "./site/date.mjs";
import { profiles } from "./site/profiles.mjs";
import { axes, opposite } from "./site/axis.mjs";
const { worldwideSun } = await import("./site/chart.mjs");
for (const value of [
  "05041993",
  "05/04/1993",
  "5/4/1993",
  "1993-04-05",
  "１９９３年４月５日",
  "０５／０４／１９９３",
  " 05.04.1993 ",
])
  assert.equal(birthISO(value), "1993-04-05");
for (const value of [
  "",
  "04",
  "29/02/1900",
  "29/02/2023",
  "31/04/2001",
  "00/12/2000",
  "05/13/2000",
  "04/05/2100",
  "31/04/202400",
  "30/02/2020",
])
  assert.throws(() => birthISO(value, "2025-01-01"));
assert.equal(birthISO("29022000"), "2000-02-29");
assert.equal(formatDate("2000-02-29"), "29/02/2000");
assert.deepEqual(worldwideSun(birthISO("05/04/1993")), [0]);
assert.deepEqual(worldwideSun(birthISO("04/05/1993")), [1]);
assert.deepEqual(worldwideSun("2024-03-20"), [11, 0]);
assert.deepEqual(
  daySigns(localTimes("20/03/2024", "", "Asia/Hong_Kong"))[0],
  [11, 0],
);
for (const [date, time, expected] of [
  ["20/03/2024", "11:00", 11],
  ["20/03/2024", "11:12", 0],
  ["21/06/2024", "04:45", 2],
  ["21/06/2024", "04:57", 3],
]) {
  assert.equal(
    sign(positions(localTimes(date, time, "Asia/Hong_Kong")[0])[0]),
    expected,
  );
}
for (const [i, month] of [9, 10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8].entries()) {
  assert.deepEqual(
    worldwideSun("2001-" + String(i + 1).padStart(2, "0") + "-15"),
    [month],
  );
  assert.equal(opposite(i), sign(i * 30 + 180));
  assert.equal(opposite(opposite(i)), i);
  assert.equal(profiles[i].length, 9);
  assert(profiles[i].join("").length >= 450);
  assert(profiles[i].slice(6).every((x) => x.length >= 14));
  assert.equal(axes[i].length, 5);
  assert(axes[i].join("").length > 135);
}
assert.equal(opposite(sign(359)), sign(179));
for (const list of [profiles, axes])
  assert.equal(new Set(list.flat()).size, list.flat().length);
console.log("v2 dates, profiles, axis pairs and HKO boundaries passed");
