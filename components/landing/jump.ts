/**
 * Menu links to the home page. A link names a section ("faq") or one card in it ("anti-dilution").
 * The page stops with the section's heading just below the fixed header, then a named card lights up.
 */
const HEADER = 65;

/** A jump asked for on another page. The home page runs it when it appears. */
let wanted: string[] | null = null;

/** Where to stop: the section's top, or the card itself when it would not fit on the screen from there. */
export function pickTarget(sectionTop: number, sectionMargin: number, cardBottom: number, viewport: number): "section" | "card" {
  return cardBottom - sectionTop + sectionMargin <= viewport - 16 ? "section" : "card";
}

function spotlight(el: HTMLElement) {
  const card = el.querySelector<HTMLElement>(".spot-target") ?? el;
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      card.classList.remove("spot");
      void card.offsetWidth; // restart the highlight when the same link is used twice
      card.classList.add("spot");
      card.addEventListener("animationend", (a) => a.animationName === "spot" && card.classList.remove("spot"));
    },
    { threshold: 0.5 },
  );
  io.observe(el);
}

export function jumpTo(ids: string[], smooth = true): boolean {
  const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
  const first = els[0];
  if (!first) return false;
  const section = first.closest("section") ?? first;
  let target: HTMLElement = section;
  if (section !== first) {
    const bottom = Math.max(...els.map((e) => e.getBoundingClientRect().bottom));
    const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || HEADER;
    if (pickTarget(section.getBoundingClientRect().top, margin, bottom, window.innerHeight) === "card") target = first;
  }
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: smooth && !calm ? "smooth" : "auto", block: "start" });
  if (section !== first) els.forEach(spotlight);
  return true;
}

/** Click handler for a menu link. On the home page it scrolls there. Elsewhere the link opens the home page first. */
export function onJump(e: React.MouseEvent, ids: string[]) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (window.location.pathname !== "/") {
    wanted = ids;
    return;
  }
  if (!jumpTo(ids)) return;
  e.preventDefault();
  window.history.pushState(null, "", `/#${ids[0]}`);
}

/** Called by the home page when it appears. */
export function finishJump() {
  if (!wanted) return;
  const ids = wanted;
  wanted = null;
  requestAnimationFrame(() => requestAnimationFrame(() => jumpTo(ids, false)));
}
