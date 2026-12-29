// Calendar components are independent of machine timezone, except today's validation limit.
const pad = (n) => String(n).padStart(2, "0");
export function todayISO(now = new Date()) {
  return [now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate())].join(
    "-",
  );
}
export function formatDate(value) {
  const text = value
    .normalize("NFKC")
    .trim()
    .replace(/\s*([/.年日月-])\s*/g, "$1");
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(
    text
      .replace(/^(\d{4})年(\d{1,2})月(\d{1,2})日?$/, "$1-$2-$3")
      .replace(/[/.]/g, "-"),
  );
  if (iso) return [pad(iso[3]), pad(iso[2]), iso[1]].join("/");
  return text
    .replace(/[.-]/g, "/")
    .replace(/^(\d{2})(\d{1,6})$/, "$1/$2")
    .replace(/^(\d{1,2}\/\d{2})(\d{1,4})$/, "$1/$2");
}
export function birthISO(value, today = todayISO()) {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(formatDate(value));
  if (!value.trim()) throw Error("請先輸入出生日期。");
  if (!match) throw Error("請按日／月／年輸入，例如 05/04/1993 或 05041993。");
  const [, day, month, year] = match;
  const iso = [year, pad(month), pad(day)].join("-");
  if (+year < 1900 || +year > 2100)
    throw Error("年份須介乎 1900 年至 2100 年。");
  if (
    +day < 1 ||
    +month < 1 ||
    +month > 12 ||
    +day > new Date(Date.UTC(+year, +month, 0)).getUTCDate()
  )
    throw Error("這個日期不存在，請檢查日、月次序及閏年。");
  if (iso > today) throw Error("出生日期不能在今天之後。");
  return iso;
}
export function bindDate(input, calendar, open) {
  calendar.max = todayISO();
  const sync = () => {
    try {
      calendar.value = birthISO(input.value);
    } catch {
      calendar.value = "";
    }
  };
  // Normalize the entire pasted value before any keyboard formatting.
  input.addEventListener("paste", (e) => {
    if (
      !e.clipboardData ||
      input.selectionStart !== 0 ||
      input.selectionEnd !== input.value.length
    )
      return;
    const value = e.clipboardData.getData("text/plain");
    if (!value) return;
    e.preventDefault();
    input.value = formatDate(value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  input.addEventListener("input", (e) => {
    input.removeAttribute("aria-invalid");
    if (
      !e.isComposing &&
      input.selectionStart === input.value.length &&
      !e.inputType?.startsWith("delete")
    )
      input.value = formatDate(input.value);
    sync();
  });
  input.onblur = () => {
    sync();
    if (calendar.value) input.value = formatDate(calendar.value);
  };
  calendar.onchange = () => {
    if (calendar.value) {
      input.value = formatDate(calendar.value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
  };
  open.onclick = () => {
    sync();
    try {
      calendar.showPicker();
    } catch {
      calendar.classList.add("fallback");
      calendar.tabIndex = 0;
      calendar.focus();
      calendar.click();
    }
  };
}
