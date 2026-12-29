import { findCities } from "./cities.mjs";

// Only accept a complete name or alias when no list item was chosen.
// A partial match must not silently supply a different location.
function key(text) {
  return text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\p{M}\p{P}\s]/gu, "");
}
export function resolveCity(value) {
  const target = key(value);
  if (!target) return null;
  const exact = findCities(value).filter((c) =>
    [c.zh, c.en, ...c.aliases].some((name) => key(name) === target),
  );
  return exact.length === 1 ? exact[0] : null;
}

export function cityPicker(input, list, toggle) {
  let results = [],
    active = -1;
  function close() {
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    active = -1;
  }
  function choose(i) {
    if (!results[i]) return;
    input.value = results[i].zh;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus({ preventScroll: true });
    close();
  }
  function open() {
    if (input.disabled) return;
    close();
    // Opening the default should still offer other cities for a quick switch.
    const isDefault = input.value === input.defaultValue;
    if (isDefault) input.select();
    results = findCities(isDefault ? "" : input.value).slice(0, 24);
    const nodes = results.map((c, i) => {
      const li = document.createElement("li");
      li.id = "city-option-" + i;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", "false");
      li.textContent = c.zh + " · " + c.en;
      const zone = document.createElement("small");
      zone.textContent = c.zone;
      li.append(zone);
      li.onclick = () => choose(i);
      return li;
    });
    if (!nodes.length) {
      const message = document.createElement("li");
      message.setAttribute("role", "option");
      message.setAttribute("aria-disabled", "true");
      message.textContent = "找不到城市，可改用自訂出生地。";
      nodes.push(message);
    }
    list.replaceChildren(...nodes);
    input.setAttribute("aria-expanded", "true");
    list.hidden = false;
    list.scrollTop = 0;
  }
  input.addEventListener("input", () => {
    if (!input.value.trim() || resolveCity(input.value)) close();
    else if (document.activeElement === input) open();
  });
  input.onclick = open;
  toggle.onmousedown = (e) => e.preventDefault();
  toggle.onclick = () => {
    if (!list.hidden) {
      close();
      return;
    }
    input.focus();
    input.select();
    open();
  };
  list.onmousedown = (e) => e.preventDefault();
  input.onblur = () => close();
  input.onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.key === "Escape" && !list.hidden) {
      e.preventDefault();
      close();
      return;
    }
    if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      choose(active);
      return;
    }
    if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    if (list.hidden) open();
    if (!results.length) return;
    if (active >= 0)
      list.children[active].setAttribute("aria-selected", "false");
    active =
      e.key === "ArrowDown"
        ? (active + 1) % results.length
        : active <= 0
          ? results.length - 1
          : active - 1;
    const item = list.children[active];
    item.setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", item.id);
    item.scrollIntoView({ block: "nearest" });
  };
  return close;
}
