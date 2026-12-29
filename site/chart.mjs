const A = globalThis.Astronomy;
function turn(x) {
  // Adding 360 to an already positive longitude can round the last
  // representable value below 30° into the next sign.
  const r = x % 360;
  if (r >= 0) return r || 0;
  // 360 is in [2^8, 2^9), so one floating-point step there is 2^8 × ε.
  return Math.min(360 + r, 360 - 256 * Number.EPSILON);
}
const minute = 60000;
export const sign = (x) => Math.floor(turn(x) / 30);
export const bodies = ["Sun", "Moon", "Mercury", "Venus", "Mars"];
export function positions(ms, count = 5) {
  const t = A.MakeTime(new Date(ms));
  return bodies
    .slice(0, count)
    .map((body) => A.Ecliptic(A.GeoVector(body, t, true)).elon);
}
export function angles(ms, lat, lon) {
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180
  )
    throw Error("請核對緯度與經度。");
  if (Math.abs(lat) >= 66) return [];
  const t = A.MakeTime(new Date(ms));
  // True ecliptic of date → true equator of date → north, west, zenith.
  // A point at longitude λ has local vector x cos λ + y sin λ.
  // Solve for zero altitude, then choose the root with negative west component.
  const [x, y] = A.CombineRotation(
    A.Rotation_ECT_EQD(t),
    A.Rotation_EQD_HOR(t, new A.Observer(lat, lon, 0)),
  ).rot;
  if (Math.hypot(x[2], y[2]) < 1e-12) return [];
  let a = Math.atan2(-x[2], y[2]);
  if (x[1] * Math.cos(a) + y[1] * Math.sin(a) > 0) a += Math.PI;
  const asc = turn((a * 180) / Math.PI);
  return [asc, asc >= 180 ? asc - 180 : asc + 180];
}
export function localTimes(date, time, zone) {
  const [d, m, y] = date.split("/").map(Number);
  const midnight = Date.UTC(y, m - 1, d);
  if (
    !/^\d{2}\/\d{2}\/\d{4}$/.test(date) ||
    y < 1900 ||
    y > 2100 ||
    new Date(midnight).getUTCDate() !== d ||
    m < 1 ||
    m > 12
  )
    throw Error("請按 DD/MM/YYYY 輸入有效日期（1900 至 2100 年）。");
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    throw Error("請使用 24 小時制 HH:MM。");
  let fmt;
  try {
    if (!zone || /^[+-]/.test(zone)) throw Error();
    fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    throw Error("請使用有效的 IANA 時區，例如 Asia/Hong_Kong。");
  }
  const wall = (ms) => {
    // Named parts avoid assumptions about punctuation or day/month order.
    const parts = {};
    for (const { type, value } of fmt.formatToParts(ms)) {
      if (type !== "literal") parts[type] = Number(value);
    }
    const { year, month, day, hour, minute, second } = parts;
    return Date.UTC(year, month - 1, day, hour % 24, minute, second);
  };
  const [h, i] = (time || "00:00").split(":").map(Number);
  const target = midnight + (h * 60 + i) * minute;
  const offsets = new Set();
  for (let j = -26; j <= 50; j++) {
    const u = midnight + j * 3600000;
    offsets.add(wall(u) - u);
  }
  const times = [];
  for (const off of offsets) {
    for (let k = 0; k < (time ? 1 : 1440); k++) {
      const local = target + k * minute;
      if (wall(local - off) === local) times.push(local - off);
    }
  }
  if (!times.length)
    throw Error("這個當地日期或時間不存在，請檢查夏令時間和時區。");
  return times.sort((a, b) => a - b);
}
export function daySigns(times) {
  // Split on gaps so that skipped instants never extend a candidate interval.
  const sets = [new Set(), new Set()];
  for (let i = 0; i < times.length; i++) {
    if (times[i - 1] + minute !== times[i])
      positions(times[i], 2).forEach((x, j) => sets[j].add(sign(x)));
    if (times[i] + minute !== times[i + 1])
      positions(times[i] + minute - 1, 2).forEach((x, j) =>
        sets[j].add(sign(x)),
      );
  }
  return sets.map((s) => [...s]);
}
export function aspect(a, b) {
  const sep = 180 - Math.abs(turn(a - b) - 180);
  const target = [0, 60, 90, 120, 180].find((x) => Math.abs(sep - x) <= 4);
  return target === undefined ? null : { target, sep };
}

// UTC+14 to UTC-12, inclusive first instant and exclusive next midnight.
// The Sun moves forward by less than one sign over this 50-hour span.
export function worldwideSun(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return [
    ...new Set(
      [Date.UTC(y, m - 1, d, -14), Date.UTC(y, m - 1, d, 36) - 1].map((t) =>
        sign(positions(t, 1)[0]),
      ),
    ),
  ];
}
