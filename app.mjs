import { connectNavigation } from "./navigation.mjs";
import { birthISO, formatDate, bindDate } from "./date.mjs";
import {
  worldwideSun,
  sign,
  positions,
  angles,
  daySigns,
  localTimes,
} from "./chart.mjs";
import { signs } from "./words.mjs";
import { cityPicker, resolveCity } from "./place.mjs";
import { reading, general } from "./reading.mjs";

const $ = (id) => document.getElementById(id);
const form = document.querySelector("form"),
  page = document.querySelector("main");
const homeTitle = $("heading").textContent,
  homeIntro = $("intro").textContent;
const closeCity = cityPicker($("city"), $("options"), $("cityOpen"));
bindDate($("date"), $("calendar"), $("picker"));

function clearError() {
  $("error").textContent = "";
  form
    .querySelectorAll("[aria-invalid]")
    .forEach((el) => el.removeAttribute("aria-invalid"));
}
function updateFields() {
  $("time").disabled = $("unknown").checked;
  const custom = $("manual").checked;
  $("city").disabled = $("cityOpen").disabled = custom;
  $("custom").hidden = $("custom").disabled = !custom;
}
function clearOccurrence() {
  $("fold").hidden = true;
  $("occurrence").replaceChildren();
}
form.oninput = (e) => {
  clearError();
  if (e.target !== $("occurrence")) clearOccurrence();
  if (
    e.target === $("time") &&
    !e.isComposing &&
    e.target.selectionStart === e.target.value.length &&
    !e.inputType?.startsWith("delete")
  ) {
    e.target.value = e.target.value
      .normalize("NFKC")
      .replace(/^(\d{2})(\d{1,2})$/, "$1:$2");
  }
  updateFields();
};
updateFields();

function placeInfo() {
  if (!$("manual").checked) {
    const query = $("city").value.trim();
    if (!query) return null;
    const city = resolveCity(query);
    if (!city)
      throw Error("請選擇完整城市名稱，或用「自訂出生地」輸入時區和座標。");
    $("city").value = city.zh;
    return city;
  }
  const zone = $("zone").value.trim();
  if (!zone) throw Error("請輸入出生地的 IANA 時區，例如 Asia/Hong_Kong。");
  const lat = $("lat").value.trim(),
    lon = $("lon").value.trim();
  if (!lat && !lon) return { zone };
  const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
  if (
    !decimal.test(lat) ||
    !decimal.test(lon) ||
    Math.abs(+lat) > 90 ||
    Math.abs(+lon) > 180
  )
    throw Error(
      "請同時填寫有效座標，緯度介乎 −90 至 90，經度介乎 −180 至 180。只看天體可兩項留空。",
    );
  return { zone, lat: +lat, lon: +lon };
}

function setHeading(title, intro) {
  $("heading").textContent = title;
  $("intro").textContent = intro;
  $("heading").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
function show(title, intro, html, source) {
  closeCity();
  page.className = "page report";
  $("home").hidden = true;
  $("back").hidden = $("result").hidden = $("note").hidden = false;
  $("back").textContent = source ? "返回目錄" : "修改資料";
  $("result").innerHTML = html + '<button id="again">重新查詢</button>';
  $("sources").open = false;
  setHeading(title, intro);
  const stopNavigation = connectNavigation($("result"));
  function leave(reset) {
    stopNavigation();
    if (location.hash) history.replaceState(null, "", location.pathname);
    page.className = "page welcome";
    $("home").hidden = false;
    $("back").hidden = $("result").hidden = $("note").hidden = true;
    $("result").replaceChildren();
    clearError();
    if (reset) {
      form.reset();
      clearOccurrence();
      updateFields();
      $("catalog").open = false;
    }
    $("birth-heading").textContent =
      !reset && !source ? "修改出生資料" : "你的出生資料";
    setHeading(homeTitle, homeIntro);
    if (source && !reset) source.focus();
    else {
      $("date").focus({ preventScroll: true });
      $("date").select();
    }
  }
  $("back").onclick = () => leave(false);
  $("again").onclick = () => leave(true);
}
signs.forEach((s, i) => {
  const b = document.createElement("button");
  b.textContent = s.name;
  b.onclick = () =>
    show(
      s.name + "性格解讀",
      "十二星座介紹 · 未套用個人出生資料",
      general(i),
      b,
    );
  $("browse").append(b);
});

function occurrence(msList) {
  if (msList.length === 1) return msList[0];
  const previous = $("occurrence").value;
  if (previous !== "" && msList[+previous] !== undefined)
    return msList[+previous];
  $("fold").hidden = false;
  $("occurrence").replaceChildren(
    new Option("請選擇", ""),
    ...msList.map(
      (t, i) =>
        new Option(
          "第" +
            (i + 1) +
            "次 · " +
            new Date(t).toISOString().slice(0, 16).replace("T", " ") +
            " UTC",
          String(i),
        ),
    ),
  );
  throw Error("夏令時間或時區改動令這個鐘點出現兩次，請確認是哪一次。");
}
form.onsubmit = (e) => {
  e.preventDefault();
  closeCity();
  clearError();
  let field = "date";
  try {
    const iso = birthISO($("date").value);
    const date = formatDate(iso);
    $("date").value = date;
    field = "time";
    const time = $("unknown").checked
      ? ""
      : $("time")
          .value.normalize("NFKC")
          .trim()
          .replace(/^(\d):(\d{2})$/, "0$1:$2");
    if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
      throw Error("請以 24 小時制輸入當地時間，例如 08:30 或 0830。");
    if (time) $("time").value = time;
    field = $("manual").checked ? "zone" : "city";
    const place = placeInfo();
    let warning = "",
      ids,
      xs,
      info,
      subtitle = date,
      reason;
    if (!place) {
      if (time)
        throw Error(
          "有出生時間時請一併提供城市或自訂時區。若只看生日，可勾選「出生時間不詳」。",
        );
      ids = [worldwideSun(iso)];
      reason =
        "只憑生日無法判定上升和下降。補上出生時間和地點才能計算。以下例子只解釋兩者的意思。";
      subtitle += " · 只按生日";
    } else {
      const { zone, lat, lon, zh } = place;
      const times = localTimes(date, time, zone);
      const normalizedZone = new Intl.DateTimeFormat("en", {
        timeZone: zone,
      }).resolvedOptions().timeZone;
      subtitle += "　" + (time || "時間不詳") + " · " + (zh || normalizedZone);
      if (!time) {
        ids = daySigns(times);
        reason =
          "日月按出生地整天的範圍列出。地球自轉使地平線所交的星座隨時間改變，缺少出生時分就無法判定上升和下降。";
      } else {
        field = "occurrence";
        const t = occurrence(times);
        if (times.length > 1)
          subtitle += "（第" + (+$("occurrence").value + 1) + "次）";
        const points = lat === undefined ? [] : angles(t, lat, lon);
        // Five minutes is an illustrative sensitivity check, not a correction
        // to the entered clock time. Test elapsed time across DST changes.
        if (points.length) {
          const nearby = [-5, 5].map((minutes) =>
            sign(angles(t + minutes * 60000, lat, lon)[0]),
          );
          if (nearby.some((i) => i !== sign(points[0]))) {
            warning =
              "上升、下降接近交界。按同一地點重算，早五分鐘上升在" +
              signs[nearby[0]].name +
              "，晚五分鐘在" +
              signs[nearby[1]].name +
              "。請核對出生時分與實際座標。";
          }
        }
        xs = positions(t).concat(points);
        ids = xs.map((x) => [sign(x)]);
        info =
          new Date(t).toISOString().slice(0, 16).replace("T", " ") +
          " UTC · " +
          normalizedZone +
          (lat === undefined ? "" : " · " + lat + "°, " + lon + "°");
        if (!points.length)
          reason =
            lat === undefined
              ? "已按時區計算天體。再提供出生地經緯度，才可以確定地平線上的上升和下降。"
              : "出生地緯度達 66° 或交點不穩定，本站保留天體位置，略去上升與下降。";
      }
    }
    show("我的星座解讀", subtitle, reading(ids, xs, info, reason, warning));
  } catch (err) {
    const msg = err.message;
    if (
      msg.includes("不存在") &&
      timeFieldFilled() &&
      !msg.includes("日期不存在")
    )
      field = "time";
    if (msg.includes("座標")) field = "lat";
    $("error").textContent = msg;
    $(field).setAttribute("aria-invalid", "true");
    $(field).focus({ preventScroll: true });
    $("error").scrollIntoView({ block: "nearest" });
  }
};
function timeFieldFilled() {
  return $("time").value && !$("time").disabled;
}
