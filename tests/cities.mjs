import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { resolveCity } from "../site/place.mjs";
import { cities, findCities } from "../site/cities.mjs";

assert.equal(cities.length, 253);
assert.equal(new Set(cities.map((c) => c.id)).size, cities.length);
assert.equal(new Set(cities.map((c) => c.zone)).size, 73);

for (const c of cities) {
  assert.ok(Number.isInteger(c.id) && c.id > 0);
  assert.ok(Number.isFinite(c.lat) && Math.abs(c.lat) <= 90);
  assert.ok(Number.isFinite(c.lon) && Math.abs(c.lon) <= 180);
  assert.ok(c.zone.includes("/"));
  new Intl.DateTimeFormat("en", { timeZone: c.zone }).format(0);
  for (const q of [c.zh, c.en, ...c.aliases]) {
    assert.ok(q.trim());
    assert.equal(resolveCity(q), c, q);
    assert.equal(findCities(q)[0], c, q);
  }
}
assert.deepEqual(
  findCities(" ")
    .slice(0, 2)
    .map((c) => c.zh),
  ["香港", "多倫多"],
);
assert.deepEqual(findCities("..."), []);
assert.deepEqual(findCities("不存在的城市"), []);
assert.deepEqual(
  findCities("香港").map((c) => c.zh),
  ["香港", "香港仔"],
);
for (const [q, name] of [
  ["hong-kong", "香港"],
  ["ＨＫ", "香港"],
  ["toR", "多倫多"],
  ["多伦多", "多倫多"],
  ["非洲不明", undefined],
  ["臺北", "台北"],
  ["montreAL", "滿地可"],
  ["Zürich", "蘇黎世"],
  ["Xi’an", "西安"],
  ["Richmond", "列治文"],
  ["richmond hill", "列治文山"],
])
  assert.equal(findCities(q)[0]?.zh, name, q);

for (const [id, name, lat, lon, zone] of [
  [1819729, "Hong Kong", 22.27832, 114.17469, "Asia/Hong_Kong"],
  [6167865, "Toronto", 43.65333, -79.38389, "America/Toronto"],
  [1819609, "Kowloon", 22.31667, 114.18333, "Asia/Hong_Kong"],
  [1668341, "Taipei", 25.05306, 121.52639, "Asia/Taipei"],
  [6173331, "Vancouver", 49.24966, -123.11934, "America/Vancouver"],
  [2147714, "Sydney", -33.86785, 151.20732, "Australia/Sydney"],
  [1283240, "Kathmandu", 27.70169, 85.3206, "Asia/Kathmandu"],
]) {
  const c = findCities(name)[0];
  assert.deepEqual([c.id, c.lat, c.lon, c.zone], [id, lat, lon, zone]);
}
console.log(
  "Passed all 253 city lookups, aliases, coordinate ranges and IANA zones.",
);

// Optional source audit. Point GEONAMES_DIR at the three unpacked text files.
if (process.env.GEONAMES_DIR) {
  const rows = new Map();
  for (const file of ["cities15000.txt", "HK.txt", "TW.txt"]) {
    const text = readFileSync(join(process.env.GEONAMES_DIR, file), "utf8");
    for (const line of text.split("\n")) {
      const row = line.split("\t");
      if (row[6] === "P") rows.set(Number(row[0]), row);
    }
  }
  for (const c of cities) {
    const source = rows.get(c.id);
    assert.ok(source, c.en);
    assert.deepEqual(
      [c.lat, c.lon, c.zone],
      [Number(source[4]), Number(source[5]), source[17]],
      c.en,
    );
  }
  console.log(
    "Matched every coordinate and zone to a GeoNames populated-place ID.",
  );
}

assert.equal(resolveCity("Hong K"), null);
assert.equal(resolveCity(" "), null);
