import { axes, relating } from "./axis.mjs";
import { profiles, headings } from "./profiles.mjs";
import { aspect } from "./chart.mjs";
import { signs, names, domains, blend } from "./words.mjs";
import { kinds, aspectText } from "./aspects.mjs";
const why = `<details><summary>為甚麼這樣解讀？</summary>
<p>摘要的優缺點取自太陽星座，講平日做事的習慣。有齊資料時，「相處」依次看上升、月亮和下降。月亮講你心裏有甚麼反應。上升講別人初見你時的印象，下降講你在親密關係和合作裏對另一個人的要求。水星看你怎樣思考和說話，金星看喜好和示愛，火星看你怎樣行動和應付衝突。</p>
<p>同樣是主動開口，白羊先問誰願意動手，巨蟹先問誰需要幫忙。這是把模式（開創、固定、變動）和元素（火、土、風、水）放在一起讀的例子。這套分類沒有量度人格的科學依據。</p></details>`;
const aliases = [
  "牡羊",
  "",
  "",
  "",
  "",
  "",
  "",
  "",
  "人馬",
  "山羊",
  "寶瓶",
  "",
];

function aspects(xs) {
  const groups = new Map();
  xs.slice(0, 5).forEach((x, i) =>
    xs.slice(0, i).forEach((y, j) => {
      const a = aspect(x, y);
      if (!a) return;
      const example = aspectText(j, i, a.target);
      if (!groups.has(a.target)) groups.set(a.target, []);
      groups
        .get(a.target)
        .push(
          `<p><b>${names[j]}與${names[i]} · ${a.sep.toFixed(2)}°</b><br>${example}</p>`,
        );
    }),
  );
  const count = [...groups.values()].flat().length;
  return `<details id="aspects"><summary>天體相位與生活例子（${count}）</summary>
  <p>太陽、月亮、水星、金星和火星兩兩比較。夾角與 0°、60°、90°、120° 或 180° 相差不多於 4° 才列出。${count ? "例子說明兩種習慣怎樣互相影響。" : "這次沒有符合的夾角，不能據此判斷欠缺甚麼性格。"}</p>
  ${kinds.map(([deg, name, meaning]) => (groups.has(deg) ? `<h3>${name} · ${deg}°</h3><p>${meaning}</p>${groups.get(deg).join("")}` : "")).join("")}</details>`;
}
const join = (row) => row.map((i) => signs[i].name).join(" 或 ");
const cut = (x, n = 2) => (Math.floor(x * 10 ** n) / 10 ** n).toFixed(n);
const heading = (number, title, id) =>
  `<h2 class="report-heading" id="${id}"><span aria-hidden="true">${number}</span>${title}</h2>`;

function profile(i) {
  const s = signs[i],
    p = profiles[i];
  return `<section class="essay"><h3>${s.name}${aliases[i] ? "（" + aliases[i] + "座）" : ""} · 性格詳解</h3>
 <p class="fine muted">${s.element}象 · ${s.mode}星座</p>
 ${headings.map((title, k) => `<h4>${title}</h4><p>${p[k]}</p>`).join("")}
 <div class="practice"><h4>下次怎樣做</h4><ol>${p
   .slice(6)
   .map((x) => `<li>${x}</li>`)
   .join("")}</ol></div></section>`;
}

function axisSection(ids, reason) {
  const a = ids[5]?.[0],
    d = ids[6]?.[0];
  const [title, front, need, risk, act] = axes[a] ?? [];
  const known = title !== undefined;
  return `<section id="axisText" class="topic" aria-labelledby="axis-title">
  <h3 id="axis-title">上升星座與下降星座</h3>
  <p>${known ? title + "。" : reason}</p>
  <div class="pair"><div><h4>上升${known ? signs[a].name : ""} · 第一印象</h4><p>${front ?? "上升講一個人剛到陌生環境時的反應。例如一見面就接手安排，有人覺得他爽快，有人覺得他愛替人作主。"}</p></div>
  <div><h4>下降${known ? signs[d].name : ""} · 相處要求</h4><p>${need ?? "下降講一個人期望親近的人怎樣回應。例如想對方凡事跟自己商量，自己卻常先決定、後通知，兩人就容易為誰有決定權而爭執。"}</p></div></div>
  ${known ? `<h4>甚麼時候容易鬧僵</h4><p>${risk}</p><h4>下次怎樣處理</h4><p>${act}</p>` : ""}
  <p class="fine muted">上升與下降相隔 180°，從出生時就能一起看。下降不能告訴你應該跟哪個星座交往。</p>
  <details class="reason"><summary>上升與下降怎樣計算？</summary>
 <p>先按出生地當年的時區和夏令時間換算世界時，再用經緯度和地球的自轉方向找到當地地平圈。黃道在東面與它相交的位置是上升，對面就是下降。不同緯度和黃道區段的升起速度不同，不能按每兩小時一個星座推算。</p>
 <p>有上升位置時，本站另算同一地點早、晚五分鐘的上升星座，若有差異就顯示提醒。五分鐘只是示範時間誤差的影響，實際時分仍以出生紀錄為準。</p></details>

  </section>`;
}
function portrait([sun, moon, , , , asc, dsc]) {
  const uncertain = sun.length > 1;
  const interaction =
    !uncertain && moon?.length === 1 && asc && dsc
      ? relating(asc[0], moon[0], dsc[0])
      : null;
  return `<section class="portrait" id="portrait">
  <p class="eyebrow">以下是傳統占星的性格傾向，未必人人符合。請按自己的生活經驗判斷。</p>
  ${uncertain ? `<p><b>太陽可能在${join(sun)}。</b>出生日期跨過換座時刻，兩份解讀只適用其中一份。要分辨，請補上出生時分和地點。</p>` : ""}
  ${sun
    .map((i) => {
      const s = signs[i];
      return `<section class="snapshot">
    <h3>${uncertain ? "若太陽在" + s.name + "，" : ""}${s.intro}</h3>
    <dl class="takeaways"><div><dt>優點</dt><dd>${s.good}</dd></div><div><dt>缺點</dt><dd>${s.bad}</dd></div>${interaction ? `<div class="relating"><dt>相處</dt><dd>${interaction}</dd></div>` : ""}</dl></section>`;
    })
    .join("")}</section>`;
}
function chart(ids, xs, reason, warning) {
  const core = [0, 1, 5, 6];
  const columns = ["sun", "moon", "asc", "dsc"];
  const row = (title, classes, render) =>
    `<tr class="${classes}"><th scope="row">${title}</th>${core.map((k, j) => render(ids[k], k, j)).join("")}</tr>`;
  return `<details class="chart-drawer" id="chart" open><summary>${heading("01", "本命星盤", "chart-title")}</summary>
 <div class="chart">
 <div class="section-title fine muted"><span>回歸黃道 · ${xs ? "按出生時分" : ids[1] ? "當地全日範圍" : "全球日期範圍"}</span><a href="#reading-title">直接看解讀 ↓</a></div>
 <table class="pillars" aria-label="太陽、月亮、上升與下降星座">
 <thead><tr><th scope="col">位置</th>${core.map((k) => `<th scope="col">${names[k]}</th>`).join("")}</tr></thead><tbody>
 ${row("星座", "characters", (r, k, j) => `<td class="${!r ? "missing" : r.length > 1 ? "uncertain" : ""}" id="${columns[j]}">${r ? join(r) : "未能判定"}</td>`)}
 ${xs ? row("度數", "measure", (r, k) => `<td>${r ? cut(xs[k] % 30) + "°" : "—"}</td>`) : ""}
 ${row("元素", "", (r) => `<td>${r?.length === 1 ? `<b data-element="${signs[r[0]].element}">${signs[r[0]].element}象</b>` : "—"}</td>`)}
 ${row("模式", "modes", (r) => `<td>${r?.length === 1 ? signs[r[0]].mode : "—"}</td>`)}
 </tbody></table>

 ${xs && !ids[5] ? `<p class="fine muted">${reason}</p>` : ""}
 ${warning ? `<p class="fine"><b>${warning}</b></p>` : ""}
 </div></details>`;
}
function planets(ids) {
  const [s, m] = ids;
  const both = s.length === 1 && m?.length === 1;
  return `<section class="topic" id="planets" aria-labelledby="planet-title"><h3 id="planet-title">${ids[2] ? "情緒、說話和行動" : "月亮與情緒反應"}</h3>
  ${
    !m
      ? "<p>月亮移動較快，只填生日無法在這裏確定月亮星座。補上出生城市可查看當地整天的範圍，當天換座就要再看出生時分。</p>"
      : (both
          ? `<h4>太陽${join(s)}與月亮${join(m)}</h4><p class="blend">${blend(s[0], m[0])}</p>`
          : "") +
        (m.length > 1
          ? `<p>這一天月亮換座，以下兩項只適用其中一項，需要出生時分確認。${s.length > 1 ? "太陽也在當天換座，兩組候選不能隨意配搭。" : ""}</p>`
          : "") +
        m
          .map(
            (i) =>
              `<h4>${m.length > 1 ? "若" : ""}月亮${m.length > 1 ? "在" : ""}${signs[i].name} · ${domains[1]}</h4><p>${signs[i].moon}</p>`,
          )
          .join("")
  }
  ${ids
    .slice(2, 5)
    .map(
      ([i], k) =>
        `<h4>${names[k + 2]}${signs[i].name} · ${domains[k + 2]}</h4><p>${signs[i][["mercury", "venus", "mars"][k]]}</p>`,
    )
    .join("")}</section>`;
}
function details(ids, xs, info) {
  if (!xs) return "";
  return `<section class="references"><h2>進階資料</h2><details class="reference"><summary>星盤數據與時間</summary>
 <p>${info}</p>${xs.map((x, k) => `<div>${names[k]} · ${join(ids[k])} ${cut(x % 30)}°　黃經 ${cut(x, 3)}°</div>`).join("")}
 <p>座內度數保留兩位小數，黃經保留三位，均無條件捨去，分座先於顯示取位。城市以代表座標計算。出生時分或座標稍有偏差，接近交界的星座就可能不同。</p></details>${aspects(xs)}</section>`;
}

function index(items) {
  return `<nav class="reading-links" aria-label="解讀目錄">${items
    .filter(Boolean)
    .map(
      ([id, short, label]) =>
        `<a href="#${id}" aria-label="${label}"><span class="compact">${short}</span><span class="long">${label}</span></a>`,
    )
    .join("")}</nav>`;
}
const overviewLink = ["reading-title", "概覽", "性格概覽"];
const axisLink = ["axisText", "上升下降", "上升下降"];
const profileLink = ["deep", "詳解", "太陽詳解"];

export function reading(ids, xs, info, reason, warning) {
  return (
    index([
      ["chart", "星盤", "本命星盤"],
      overviewLink,
      axisLink,
      ids[1] &&
        (xs
          ? ["planets", "行星", "情緒與行星"]
          : ["planets", "月亮", "月亮與情緒"]),
      profileLink,
      xs && ["aspects", "相位", "天體相位"],
    ]) +
    chart(ids, xs, reason, warning) +
    heading("02", "性格概覽", "reading-title") +
    portrait(ids) +
    `
  ${axisSection(ids, reason)}${planets(ids)}
  <div id="deep" role="group" aria-label="太陽詳解">${ids[0].map(profile).join("")}</div>${why}${details(ids, xs, info)}`
  );
}
export function general(i) {
  return (
    index([overviewLink, profileLink, axisLink]) +
    heading("01", "性格概覽", "reading-title") +
    portrait([[i]]) +
    `<div id="deep" role="group" aria-label="太陽詳解">${profile(i)}</div>` +
    axisSection(
      [],
      "單看太陽星座，無法判定上升或下降。請返回表單輸入出生日期、時間和城市。",
    ) +
    why
  );
}
