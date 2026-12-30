// Page motion, built on Motion (motion.dev).
// Everything here is progressive: without this script, or with reduced motion, the page is simply still.
import { animate, inView, scroll } from "motion";

declare global {
  interface Window {
    __motionReady?: boolean;
  }
}

const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Blocks and groups fade up the first time they are seen. Groups stagger their children. */
function reveals() {
  // Entrances run as native animations of transform and opacity, so the browser plays them
  // off the main thread: no script and no style work per frame, however many are on screen.
  const rise = (element: Element, distance: number, delay = 0) => {
    // The stylesheet hides anything not yet marked; the animation covers the delay before it starts.
    element.setAttribute("data-in", "");
    element.animate(
      [
        { opacity: 0, transform: `translateY(${distance}px)` },
        { opacity: 1, transform: "none" },
      ],
      { duration: 760, delay, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "backwards" },
    );
  };
  const watch = (selector: string, margin: string, play: (element: Element) => void) => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          play(entry.target);
        }
      },
      { rootMargin: margin },
    );
    document.querySelectorAll(selector).forEach((element) => observer.observe(element));
  };
  watch("[data-reveal]", "0px 0px -12% 0px", (element) => rise(element, 24));
  watch("[data-reveal-group]", "0px 0px -10% 0px", (group) => {
    Array.from(group.children).forEach((child, index) => rise(child, 20, Math.min(index, 8) * 70));
  });
}

/** The scroll position a tile is measured from. In the pile it is a marker that never sticks. */
function anchor(element: HTMLElement): HTMLElement {
  const item = element.closest<HTMLElement>("[data-stack-item]");
  const mark = item?.previousElementSibling;
  return mark instanceof HTMLElement ? mark : (element.closest<HTMLElement>(".tile") ?? element);
}

/** Project cards pile up: each one sticks, and steps back as the next slides over it. */
function stack() {
  if (!window.matchMedia("(min-width: 60rem) and (min-height: 44rem)").matches) return;
  const items = Array.from(document.querySelectorAll<HTMLElement>("[data-stack-item]"));
  items.forEach((item, index) => {
    const next = items[index + 1];
    const card = item.firstElementChild;
    if (!next || !card) return;
    scroll(animate(card, { scale: [1, 0.94] }, { ease: "linear" }), {
      target: anchor(next),
      offset: ["start end", "start 0.15"],
    });
  });
}

/** Pictures come up and settle while their tile scrolls into view. */
function settle() {
  document.querySelectorAll<HTMLElement>("[data-settle]").forEach((element) => {
    scroll(animate(element, { y: ["9%", "0%"], scale: [0.96, 1] }, { ease: "linear" }), {
      target: anchor(element),
      offset: ["start end", "start 0.45"],
    });
  });
  document.querySelectorAll<HTMLElement>("[data-settle-late]").forEach((element) => {
    scroll(animate(element, { y: ["26%", "0%"] }, { ease: "linear" }), {
      target: anchor(element),
      offset: ["start end", "start 0.25"],
    });
  });
}

/** Full-screen project scenes: the site scrolls inside its frame while the sheet is pinned. */
function scenes() {
  const tracks = Array.from(document.querySelectorAll<HTMLElement>("[data-scene]"));
  const first = tracks[0]?.firstElementChild;
  if (!first || getComputedStyle(first).position !== "sticky") return;

  // Where the browser has scroll-driven animations, the stylesheet moves everything that follows
  // the scroll continuously, off the main thread. The script keeps only the on/off states.
  const native = CSS.supports("animation-timeline: view()");

  tracks.forEach((track, index) => {
    const next = tracks[index + 1];
    const inner = track.querySelector<HTMLElement>("[data-scene-inner]");
    const visual = track.querySelector<HTMLElement>("[data-scene-visual]");
    const phone = track.querySelector<HTMLElement>("[data-scene-phone]");
    const image = track.querySelector<HTMLElement>("[data-scene-pan]");
    const frame = image?.parentElement;

    // Arriving: the picture rises into place as the sheet comes up.
    if (!native && visual) {
      scroll(animate(visual, { y: ["14%", "0%"], scale: [0.94, 1] }, { ease: "linear" }), {
        target: track,
        offset: ["start end", "start start"],
      });
    }
    if (!native && phone) {
      scroll(animate(phone, { y: ["45%", "0%"] }, { ease: "linear" }), {
        target: track,
        offset: ["start 0.6", "start -0.15"],
      });
    }

    // Pinned: scroll through the capture. The last screen of every track but the final one
    // belongs to the next sheet sliding over, so the capture finishes before that.
    if (!native && image && frame) {
      let travel = 0;
      let share = 1;
      const measure = () => {
        const pinned = track.offsetHeight - window.innerHeight;
        share = next ? Math.max(0.1, (pinned - window.innerHeight) / pinned) : 1;
        travel = Math.max(0, image.offsetHeight - frame.clientHeight);
      };
      measure();
      window.addEventListener("resize", measure);
      image.addEventListener("load", measure);
      scroll(
        (progress: number) => {
          const moved = Math.min(1, progress / share) * travel;
          image.style.transform = `translate3d(0, ${-moved.toFixed(1)}px, 0)`;
        },
        { target: track, offset: ["start start", "end end"] },
      );
    }

    // The part of the pinned scroll that belongs to this sheet, measured once and on resize.
    let part = 1;
    const size = () => {
      const pinned = track.offsetHeight - window.innerHeight;
      part = next ? Math.max(0.1, (pinned - window.innerHeight) / pinned) : 1;
    };
    size();
    window.addEventListener("resize", size);
    const share = () => part;

    // A row of panels wider than the screen: the pinned scroll moves it sideways.
    const strip = track.querySelector<HTMLElement>("[data-scene-strip]");
    if (!native && strip && getComputedStyle(strip).display === "flex") {
      const bar = track.querySelector<HTMLElement>("[data-scene-bar]");
      let travel = 0;
      const measure = () => {
        travel = Math.max(0, strip.scrollWidth - document.documentElement.clientWidth);
      };
      measure();
      window.addEventListener("resize", measure);
      scroll(
        (progress: number) => {
          const moved = Math.min(1, progress / share());
          strip.style.transform = `translate3d(${(-moved * travel).toFixed(1)}px, 0, 0)`;
          if (bar) bar.style.transform = `scaleX(${moved.toFixed(4)})`;
        },
        { target: track, offset: ["start start", "end end"] },
      );
    }

    // Rows that light up one after another while the sheet is pinned.
    const rows = Array.from(track.querySelectorAll<HTMLElement>("[data-scene-rows] li"));
    if (rows.length) {
      let shown = -1;
      scroll(
        (progress: number) => {
          const lit = Math.ceil(((progress / share() - 0.12) / 0.55) * rows.length);
          if (lit === shown) return;
          shown = lit;
          rows.forEach((row, at) => row.toggleAttribute("data-lit", at < lit));
        },
        { target: track, offset: ["start 0.35", "end end"] },
      );
    }

    // A list where one item is open at a time.
    const items = Array.from(track.querySelectorAll<HTMLElement>("[data-work-item]"));
    if (items.length) {
      let active = -1;
      const open = (index: number) => {
        if (index === active) return;
        active = index;
        items.forEach((item, at) => item.toggleAttribute("data-active", at === index));
      };
      open(0);
      scroll(
        (progress: number) => open(Math.min(items.length - 1, Math.floor((progress / share()) * items.length))),
        { target: track, offset: ["start start", "end end"] },
      );
    }

    // Leaving: the sheet steps back and dims while the next one covers it.
    if (!native && next && inner) {
      scroll(animate(inner, { scale: [1, 0.95], opacity: [1, 0.35] }, { ease: "linear" }), {
        target: next,
        offset: ["start end", "start start"],
      });
    }
  });
}

/** The projects page: scrolling flies through a window into each project's world. */
function portals() {
  const track = document.querySelector<HTMLElement>("[data-portals]");
  const stage = track?.firstElementChild;
  if (!track || !stage || getComputedStyle(stage).position !== "sticky") return;
  const worlds = Array.from(track.querySelectorAll<HTMLElement>("[data-portal]"));
  const links = Array.from(track.querySelectorAll<HTMLAnchorElement>("[data-portal-link]"));
  const intro = track.querySelector<HTMLElement>("[data-portal-intro]");
  const count = worlds.length;
  // Share of each project's scroll spent going in; the rest is spent inside.
  const travel = 0.62;
  // The first world starts as a card on the intro screen: the way in. Its size comes from the stylesheet.
  const door = Number.parseFloat(getComputedStyle(stage).getPropertyValue("--door")) || 0.5;
  const ease = (t: number) => t * t * (3 - 2 * t);
  const clamp = (t: number) => Math.min(1, Math.max(0, t));
  let current = -1;
  // With scroll-driven animations the stylesheet moves the worlds; this only flips states.
  const native = CSS.supports("animation-timeline: view()");
  const seen: boolean[] = [];

  const render = (progress: number) => {
    const at = progress * count;
    let inside = -1;
    worlds.forEach((world, index) => {
      const going = ease(clamp((at - index) / travel));
      const open = index === 0 ? door + (1 - door) * going : going;
      const past = index < count - 1 ? ease(clamp((at - index - 1) / travel)) : 0;
      if (!native) {
        world.style.setProperty("--open", open.toFixed(4));
        if (index === 0) world.style.setProperty("--shift", (1 - going).toFixed(4));
        world.style.setProperty("--past", past.toFixed(4));
        world.style.setProperty("--settled", clamp((open - 0.85) / 0.15).toFixed(3));
      }
      // A world fully covered by the next one no longer needs painting.
      const visible = open > 0.001 && past < 1;
      if (visible !== seen[index]) {
        seen[index] = visible;
        world.toggleAttribute("data-seen", visible);
      }
      if (index === 0) world.toggleAttribute("data-open", going >= 0.999);
      if (open > 0.6) inside = index;
    });
    if (!native && intro) intro.style.opacity = (1 - clamp(at / 0.35)).toFixed(3);
    if (inside !== current) {
      current = inside;
      worlds.forEach((world, index) => {
        world.inert = index !== inside;
        const terminal = world.querySelector("[data-portal-term]");
        terminal?.classList.add("will-type");
        terminal?.classList.toggle("is-typing", index === inside);
      });
      links.forEach((link, index) => link.setAttribute("aria-current", String(index === inside)));
    }
  };

  const pinned = () => track.offsetHeight - window.innerHeight;
  const top = () => track.getBoundingClientRect().top + window.scrollY;
  // Where the page sits once you are fully inside a given project.
  const rest = (index: number) => top() + ((index + travel + 0.12) / count) * pinned();

  const wanted = worlds.findIndex((world) => `#${world.id}` === window.location.hash);
  if (wanted >= 0) window.scrollTo(0, rest(wanted));
  render(0);
  scroll(render, { target: track, offset: ["start start", "end end"] });

  links.forEach((link, index) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      window.scrollTo({ top: rest(index), behavior: "smooth" });
    });
  });
}

/** Terminals type their commands the first time they are seen. */
function terminals() {
  document.querySelectorAll("[data-terminal]").forEach((terminal) => terminal.classList.add("will-type"));
  inView("[data-terminal]", (terminal) => terminal.classList.add("is-typing"), { amount: 0.8 });
}

/** A slow drift against the scroll, for the portrait. */
function parallax() {
  if (CSS.supports("animation-timeline: view()")) return;
  document.querySelectorAll<HTMLElement>("[data-parallax]").forEach((element) => {
    const distance = Number(element.dataset.parallax) || 40;
    const target = element.closest<HTMLElement>("section") ?? element;
    scroll(animate(element, { y: [0, distance] }, { ease: "linear" }), {
      target,
      offset: ["start start", "end start"],
    });
  });
}

if (!calm) {
  reveals();
  stack();
  scenes();
  portals();
  terminals();
  settle();
  parallax();
}
window.__motionReady = true;
