import { useState, useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Menu, X, Moon, Sun } from "lucide";
import { MorphIcon } from "morphicons/react";

interface Props {
  lang: string;
  currentPath: string;
  localizedPaths?: Partial<Record<"en" | "es", string>>;
  messages: {
    brandHomeLabel: string;
    mainNavigationLabel: string;
    mobileNavigationLabel: string;
    navigationMenuLabel: string;
    switchToDark: string;
    switchToLight: string;
    openMenu: string;
    closeMenu: string;
    languageCode: string;
    languages: {
      en: string;
      es: string;
    };
    links: {
      home: string;
      projects: string;
      about: string;
      blog: string;
      videos: string;
    };
    cta: string;
  };
}

type Theme = "light" | "dark";

function getLocalizedPath(
  currentPath: string,
  targetLang: "en" | "es",
  localizedPaths?: Partial<Record<"en" | "es", string>>,
) {
  if (localizedPaths?.[targetLang]) {
    return localizedPaths[targetLang];
  }

  const normalizedPath = currentPath.startsWith("/") ? currentPath : `/${currentPath}`;

  if (normalizedPath === "/") {
    return `/${targetLang}/`;
  }

  if (/^\/(en|es)(\/|$)/.test(normalizedPath)) {
    return normalizedPath.replace(/^\/(en|es)(?=\/|$)/, `/${targetLang}`);
  }

  return `/${targetLang}${normalizedPath}`;
}

export default function NavBar({ lang, currentPath, localizedPaths, messages }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>("light");
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);
  const SCROLL_THRESHOLD = 10;

  // — Theme —
  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const initial: Theme =
      stored === "light" || stored === "dark"
        ? stored
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
    document.documentElement.style.colorScheme = initial;
  }, []);

  function applyTheme(next: Theme) {
    setTheme(next);
    localStorage.setItem("theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
    document.documentElement.style.colorScheme = next;
  }

  // The new theme opens as a circle from the button that was pressed.
  function toggleTheme(event: MouseEvent<HTMLButtonElement>) {
    const next: Theme = theme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!("startViewTransition" in document) || reduceMotion) {
      applyTheme(next);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.style.setProperty("--theme-x", `${x}px`);
    root.style.setProperty("--theme-y", `${y}px`);
    root.style.setProperty("--theme-r", `${radius}px`);
    root.classList.add("theme-switch");
    const transition = document.startViewTransition(() => flushSync(() => applyTheme(next)));
    transition.finished.finally(() => root.classList.remove("theme-switch"));
  }

  // — Scroll —
  useEffect(() => {
    function handleScroll() {
      if (menuOpen) return;
      const currentY = window.scrollY;
      const atTop = currentY < SCROLL_THRESHOLD;
      const scrollingUp = currentY < lastScrollY.current;

      setScrolled(!atTop);
      setHidden(!atTop && !scrollingUp);
      lastScrollY.current = currentY;
    }

    lastScrollY.current = window.scrollY;
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [menuOpen]);

  // — Menu —
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    if (menuOpen) {
      setScrolled(true);
      setHidden(false);
    } else {
      const atTop = window.scrollY < SCROLL_THRESHOLD;
      setScrolled(!atTop);
      setHidden(false);
      lastScrollY.current = window.scrollY;
    }
  }, [menuOpen]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const dark = theme === "dark";

  const navLinks = [
    { href: `/${lang}/`, label: messages.links.home },
    { href: `/${lang}/projects/`, label: messages.links.projects },
    { href: `/${lang}/about/`, label: messages.links.about },
    { href: `/${lang}/blog/`, label: messages.links.blog },
    { href: `/${lang}/videos/`, label: messages.links.videos },
  ];
  const englishHref = getLocalizedPath(currentPath, "en", localizedPaths);
  const spanishHref = getLocalizedPath(currentPath, "es", localizedPaths);
  const normalizedCurrent = currentPath.endsWith("/") ? currentPath : `${currentPath}/`;
  const isCurrent = (href: string) =>
    href === `/${lang}/` ? normalizedCurrent === href : normalizedCurrent.startsWith(href);
  const glass = scrolled && !menuOpen;
  const iconButton =
    "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink/80 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-ink";

  return (
    <>
      <header
        style={{
          background: glass ? "var(--nav-glass)" : "transparent",
          backdropFilter: glass ? "saturate(180%) blur(20px)" : "none",
          WebkitBackdropFilter: glass ? "saturate(180%) blur(20px)" : "none",
          borderBottomColor: glass ? "var(--hairline)" : "transparent",
          transform: hidden ? "translateY(-100%)" : "translateY(0)",
        }}
        className="fixed top-0 left-0 right-0 z-50 border-b transition-[transform,background-color,border-color] duration-300 motion-reduce:transition-none"
      >
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-4 px-[22px] md:px-10">
          <a href={`/${lang}/`} aria-label={messages.brandHomeLabel} className="-ml-1 flex size-11 shrink-0 items-center justify-center">
            <img
              src="/logo-dark.svg"
              alt="Sebastian Sanchez"
              width="32"
              height="32"
              className={`size-8 select-none ${dark ? "invert" : ""}`}
              draggable={false}
            />
          </a>

          <nav aria-label={messages.mainNavigationLabel} className="hidden items-center gap-8 text-sm md:flex">
            {navLinks.map(({ href, label }) => (
              <a
                key={href}
                href={href}
                aria-current={isCurrent(href) ? "page" : undefined}
                className={`rounded-sm transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink ${isCurrent(href) ? "text-ink" : "text-ink/70"}`}
              >
                {label}
              </a>
            ))}
            <a
              href={`/${lang}/contact/`}
              aria-current={isCurrent(`/${lang}/contact/`) ? "page" : undefined}
              className="btn btn-small"
            >
              {messages.cta}
            </a>
          </nav>

          <div className="-mr-2 flex items-center">
            <div className={`transition-opacity duration-200 ${menuOpen ? "pointer-events-none opacity-0" : "opacity-100"}`}>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={dark ? messages.switchToLight : messages.switchToDark}
                title={dark ? messages.switchToLight : messages.switchToDark}
                className={iconButton}
              >
                <MorphIcon icon={dark ? Sun : Moon} size={18} reducedMotion="user" />
              </button>
            </div>

            <div className={`transition-opacity duration-200 ${menuOpen ? "pointer-events-none opacity-0" : "opacity-100"}`}>
              <details className="group relative select-none">
                <summary className={`${iconButton} list-none text-xs font-medium`}>
                  {messages.languageCode}
                </summary>
                <div className="absolute right-0 top-full z-50 mt-2 min-w-36 rounded-2xl border border-hairline bg-page p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
                  <a href={englishHref} lang="en" className="block rounded-xl px-3 py-2.5 text-sm text-ink transition-colors hover:bg-band">{messages.languages.en}</a>
                  <a href={spanishHref} lang="es" className="block rounded-xl px-3 py-2.5 text-sm text-ink transition-colors hover:bg-band">{messages.languages.es}</a>
                </div>
              </details>
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={menuOpen ? messages.closeMenu : messages.openMenu}
              aria-expanded={menuOpen}
              aria-controls="fullscreen-menu"
              className={`${iconButton} md:hidden`}
            >
              <MorphIcon icon={menuOpen ? X : Menu} size={20} reducedMotion="user" />
            </button>
          </div>
        </div>
      </header>

      <div
        id="fullscreen-menu"
        role="dialog"
        aria-modal="true"
        aria-label={messages.navigationMenuLabel}
        className={`fixed inset-0 z-40 flex flex-col bg-page transition-[opacity,visibility] duration-300 motion-reduce:transition-none md:hidden ${menuOpen ? "menu-open visible opacity-100" : "pointer-events-none invisible opacity-0"}`}
      >
        <nav aria-label={messages.mobileNavigationLabel} className="flex flex-col px-[22px] pt-24">
          {navLinks.map(({ href, label }, index) => (
            <a
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              aria-current={isCurrent(href) ? "page" : undefined}
              style={{ "--i": index } as CSSProperties}
              className="menu-link t-title border-b border-hairline py-4 text-ink"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="menu-link mt-auto px-[22px] pb-10" style={{ "--i": navLinks.length } as CSSProperties}>
          <a href={`/${lang}/contact/`} onClick={() => setMenuOpen(false)} className="btn w-full">
            {messages.cta}
          </a>
        </div>
      </div>
    </>
  );
}
