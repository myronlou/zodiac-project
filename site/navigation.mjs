// Reports only live in the current view. Keep fragment links keyboard-friendly
// without adding obsolete results or personal details to browser history.
export function connectNavigation(report) {
  const nav = report.querySelector(".reading-links");
  const entries = Array.from(nav.querySelectorAll("a"), (link) => ({
    link,
    target: report.querySelector(link.hash),
  }));
  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true };
  const root = document.documentElement;
  let current,
    frame = 0;
  function select(entry) {
    if (current === entry) return;
    current?.link.removeAttribute("aria-current");
    current = entry;
    entry.link.setAttribute("aria-current", "location");
  }
  function measure() {
    root.style.setProperty("--index-height", nav.offsetHeight + "px");
  }
  function update() {
    frame = 0;
    const threshold = nav.offsetHeight + 24;
    const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
    const active = entries
      .filter(({ target }) => target.getBoundingClientRect().top <= threshold)
      .at(-1);
    select(atEnd ? entries.at(-1) : (active ?? entries[0]));
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  report.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener(
      "click",
      (event) => {
        event.preventDefault();
        const entry = entries.find(({ link: tab }) => tab.hash === link.hash);
        if (!entry) return;
        const { target } = entry;
        if (target instanceof HTMLDetailsElement) target.open = true;
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "start" });
        select(entry);
      },
      { signal: controller.signal },
    );
  });
  const observer = new ResizeObserver(() => {
    measure();
    schedule();
  });
  observer.observe(nav);
  observer.observe(report);
  window.addEventListener("scroll", schedule, options);
  window.addEventListener("resize", schedule, options);
  measure();
  update();
  return () => {
    observer.disconnect();
    controller.abort();
    cancelAnimationFrame(frame);
    root.style.removeProperty("--index-height");
  };
}
