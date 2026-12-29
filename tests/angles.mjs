import assert from "node:assert/strict";
import { createRequire } from "node:module";

const A = (globalThis.Astronomy = createRequire(import.meta.url)(
  "../site/astronomy.js",
));
const { angles, positions, sign, localTimes, daySigns, worldwideSun } =
  await import("../site/chart.mjs");

const rad = Math.PI / 180;
const wrap = (x) => x - 360 * Math.floor(x / 360);
const distance = (a, b) => Math.abs(wrap(a - b + 180) - 180);

// Alternate derivation in the true equatorial frame. Only GAST and true
// obliquity come from the engine; none of the rotation helpers are used.
function analytic(ms, lat, lon) {
  const t = A.MakeTime(new Date(ms));
  const theta = (15 * A.SiderealTime(t) + lon) * rad;
  const phi = lat * rad;
  const epsilon = A.e_tilt(t).tobl * rad;
  const { sin, cos } = Math;
  const c = cos(phi) * cos(theta);
  const s = cos(phi) * sin(theta) * cos(epsilon) + sin(phi) * sin(epsilon);
  const root = Math.atan2(c, -s);
  const east = (l) => -sin(theta) * cos(l) + cos(theta) * cos(epsilon) * sin(l);
  const asc = wrap((east(root) > 0 ? root : root + Math.PI) / rad);
  return {
    asc,
    east: (deg) => east(deg * rad),
    zenith: (deg) => c * cos(deg * rad) + s * sin(deg * rad),
  };
}

// Synthetic UTC, geographic latitude, east-positive longitude, Swiss
// ascendant, Swiss equal-house cusp 7. See METHODOLOGY.md for provenance.
const fixtures = [
  ["2000-01-01T12:00Z", 0, 0, 11.373899605, 191.373899605],
  ["1987-06-21T03:00Z", 22.32, 114.17, 159.680109339, 339.680109339],
  ["1955-09-23T17:00Z", -33.87, 151.21, 121.764622863, 301.764622863],
  ["2024-11-03T05:30Z", 43.65, -79.38, 146.314689634, 326.314689634],
  ["2024-11-03T06:30Z", 43.65, -79.38, 157.798292875, 337.798292875],
  ["2024-03-10T06:59Z", 43.65, -79.38, 260.625077257, 80.625077257],
  ["2024-03-10T07:00Z", 43.65, -79.38, 260.839218388, 80.839218388],
  ["2026-03-20T14:46Z", 22.32, 114.17, 237.664557926, 57.664557926],
  ["2026-03-20T14:46Z", 43.65, -79.38, 74.935808241, 254.935808241],
  ["2026-03-20T14:46Z", -33.87, 151.21, 294.125570932, 114.125570932],
  ["2026-03-20T14:46Z", -34.6, -58.38, 59.00074665, 239.00074665],
  ["2026-03-20T14:46Z", 0, -78.45, 53.583949867, 233.583949867],
  ["2026-03-20T14:46Z", 65.9, 30, 168.756903223, 348.756903223],
  ["2026-03-20T14:46Z", -65.9, -135, 357.038832672, 177.038832672],
  ["2026-12-21T20:50Z", 27.72, 85.32, 213.671948279, 33.671948279],
  ["1972-07-01T00:00Z", 51.508, -0.128, 21.115309663, 201.115309663],
  ["2000-02-29T23:00Z", -18.14, 178.44, 49.034951007, 229.034951007],
  ["2015-06-30T12:34Z", -13.83, -171.75, 24.46338307, 204.46338307],
  ["2000-01-01T03:42Z", 22.32, 114.17, 359.716525379, 179.716525379],
  ["2000-01-01T03:43Z", 22.32, 114.17, 0.048908817, 180.048908817],
];
let maxSwiss = 0,
  maxFormula = 0,
  n = 0;
function check(ms, lat, lon) {
  const [a, d] = angles(ms, lat, lon);
  const alt = analytic(ms, lat, lon);
  n++;
  maxFormula = Math.max(
    maxFormula,
    distance(a, alt.asc),
    distance(d, alt.asc + 180),
  );
  assert(maxFormula < 1e-9);
  assert(a >= 0 && a < 360 && d >= 0 && d < 360);
  assert(alt.east(a) > 0 && alt.east(d) < 0);
  assert(Math.abs(alt.zenith(a)) < 1e-12 && Math.abs(alt.zenith(d)) < 1e-12);
  assert(Math.abs(distance(a, d) - 180) < 1e-10);
  assert.equal(sign(d), (sign(a) + 6) % 12);
  return [a, d];
}
for (const [iso, lat, lon, asc, dsc] of fixtures) {
  const [a, d] = check(Date.parse(iso), lat, lon);
  maxSwiss = Math.max(maxSwiss, distance(a, asc), distance(d, dsc));
  assert(maxSwiss < 0.001, iso);
  assert.deepEqual([sign(a), sign(d)], [sign(asc), sign(dsc)]);
}
for (const lat of [-65.999, -45, 0, 22.32, 43.65, 65.999]) {
  for (const lon of [-180, -79.38, 0, 114.17, 180]) {
    for (let m = 0; m < 1440; m += 10)
      check(Date.UTC(2024, 1, 29, 0, m), lat, lon);
  }
}
const histogram = Array(12).fill(0);
const hkDay = localTimes("01/01/2000", "", "Asia/Hong_Kong");
assert.equal(hkDay.length, 1440);
for (const ms of hkDay) {
  const [a] = check(ms, 22.32, 114.17);
  histogram[sign(a)]++;
}
assert(histogram.every((x) => x > 0));
assert(Math.min(...histogram) < 120 && Math.max(...histogram) > 120);
for (const lat of [66, -66, 89.999, 90, -90])
  assert.deepEqual(angles(0, lat, 0), []);
for (const pair of [
  [91, 0],
  [0, -181],
  [NaN, 0],
  [0, Infinity],
])
  assert.throws(() => angles(0, ...pair));
for (let edge = 30; edge <= 360; edge += 30) {
  const ulp = Number.EPSILON * 2 ** Math.floor(Math.log2(edge));
  assert.equal(sign(edge - ulp), edge / 30 - 1);
  assert.equal(sign(edge), (edge / 30) % 12);
}
assert.equal(sign(-1e-16), 11);
assert.equal(sign(359 + 180), sign(179));

const hk = "Asia/Hong_Kong",
  tor = "America/Toronto";
const local = (date, time, zone) => {
  const times = localTimes(date, time, zone);
  assert.equal(times.length, 1);
  return times[0];
};
assert.throws(() => localTimes("10/03/2024", "02:30", tor));
const repeated = localTimes("03/11/2024", "01:30", tor);
assert.deepEqual(
  repeated,
  ["2024-11-03T05:30Z", "2024-11-03T06:30Z"].map(Date.parse),
);
assert.deepEqual(
  repeated.map((t) => sign(angles(t, 43.65, -79.38)[0])),
  [4, 5],
);
assert.equal(
  local("10/03/2024", "03:00", tor) - local("10/03/2024", "01:59", tor),
  60000,
);
assert.equal(
  localTimes("07/04/2024", "01:45", "Australia/Lord_Howe").length,
  2,
);
assert.throws(() => localTimes("06/10/2024", "02:15", "Australia/Lord_Howe"));
assert.equal(local("01/07/1975", "12:00", hk), Date.parse("1975-07-01T03:00Z"));
assert.equal(local("01/07/2024", "12:00", hk), Date.parse("2024-07-01T04:00Z"));
assert.equal(
  local("01/01/2000", "00:00", "Asia/Kathmandu"),
  Date.parse("1999-12-31T18:15Z"),
);
assert.throws(() => localTimes("30/12/2011", "", "Pacific/Apia"));
assert.throws(() => localTimes("01/01/2000", "01:00", ""));

// HKO Almanac 2026 p. 23. Times are published to the minute, not the
// exact second of the transition. Compare longitude there and bracket both.
const spring = local("20/03/2026", "22:46", hk);
const winter = local("22/12/2026", "04:50", hk);
assert.equal(spring, Date.parse("2026-03-20T14:46Z"));
assert.equal(winter, Date.parse("2026-12-21T20:50Z"));
assert.equal(winter, local("21/12/2026", "15:50", tor));
const same = local("20/03/2026", "10:46", tor);
assert.deepEqual(positions(spring, 2), positions(same, 2));
assert.notEqual(
  sign(angles(spring, 22.32, 114.17)[0]),
  sign(angles(same, 43.65, -79.38)[0]),
);
for (const [t, edge] of [
  [spring, 0],
  [winter, 270],
]) {
  assert(distance(positions(t, 1)[0], edge) < 0.001);
  // The calculated crossing should round to the published minute.
  let lo = t - 60000,
    hi = t + 60000;
  while (hi - lo > 1) {
    const mid = Math.floor((hi + lo) / 2);
    if (wrap(positions(mid, 1)[0] - edge + 180) < 180) lo = mid;
    else hi = mid;
  }
  assert(Math.abs(hi - t) < 30000);
  console.log("HKO target", edge, "degrees. Offset from minute in ms", hi - t);
}
for (const [zone, date, before, after, s] of [
  [hk, "20/03/2026", "22:35", "22:55", 0],
  [tor, "20/03/2026", "10:35", "10:55", 0],
  [hk, "22/12/2026", "04:40", "05:00", 9],
  [tor, "21/12/2026", "15:40", "16:00", 9],
]) {
  const expected = [(s + 11) % 12, s];
  assert.deepEqual(
    [before, after].map((time) =>
      sign(positions(local(date, time, zone), 1)[0]),
    ),
    expected,
  );
  assert.deepEqual(daySigns(localTimes(date, "", zone))[0], expected);
  assert.deepEqual(worldwideSun(date.split("/").reverse().join("-")), expected);
}
assert.deepEqual(daySigns(localTimes("21/12/2026", "", hk))[0], [8]);
assert.deepEqual(daySigns(localTimes("22/12/2026", "", tor))[0], [9]);
console.log({
  swissFixtures: fixtures.length,
  maxSwiss,
  geometryChecks: n,
  maxFormula,
  minutesPerSign: histogram,
});
console.log("Angle, time-zone and HKO boundary checks passed");

// HKO daylight saving dates and IANA tzdb 2026a, Rule HK (1979).
const hkClock = (date, time) => localTimes(date, time, "Asia/Hong_Kong");
const hkPair = (ms) => angles(ms, 22.3193, 114.1694).map(sign);
assert.throws(() => hkClock("13/05/1979", "03:45"), /不存在/);
const hkRepeated = hkClock("21/10/1979", "02:45");
assert.deepEqual(hkRepeated, [
  Date.parse("1979-10-20T17:45Z"),
  Date.parse("1979-10-20T18:45Z"),
]);
assert.deepEqual(hkRepeated.map(hkPair), [
  [4, 10],
  [5, 11],
]);
for (const [year, utc, pair] of [
  [1979, 3, [5, 11]],
  [1978, 4, [6, 0]],
]) {
  const instant = Date.UTC(year, 6, 1, utc);
  assert.deepEqual(hkClock("01/07/" + year, "12:00"), [instant]);
  assert.deepEqual(hkPair(instant), pair);
}
console.log(
  "1978–79 Hong Kong offsets, gap, fold and both horizon signs passed",
);
