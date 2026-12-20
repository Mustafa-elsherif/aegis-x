import { lazy, Suspense, useEffect, useState } from "react";
import type { ConsoleMode } from "./Console";
import { type Lang, STRINGS } from "./i18n";
import { IconMenu } from "./icons";
import { LanguageSwitch, Menu } from "./Landing";
import { LoadBoundary } from "./LoadBoundary";
import { LogoMark } from "./Logo";
import { words } from "./words";
import { Journey } from "./Journey";
import { LANGUAGE_KEY, SITE } from "./site";
import "./landing.css";

// The console carries the map engine and the reading pages carry long copy, so each
// loads on first visit instead of with the landing page.
const Console = lazy(() => import("./Console").then((m) => ({ default: m.Console })));
const AboutView = lazy(() => import("./AboutView").then((m) => ({ default: m.AboutView })));
const EvaluationView = lazy(() => import("./EvaluationView").then((m) => ({ default: m.EvaluationView })));
const NotFoundView = lazy(() => import("./NotFoundView").then((m) => ({ default: m.NotFoundView })));

const LANGS: Lang[] = ["ar", "en", "fr", "de", "it"];
const CONSOLE_MODES: ConsoleMode[] = ["what-if", "city", "alerts"];

function initialLang(): Lang {
  let stored = null;
  try {
    stored = localStorage.getItem(LANGUAGE_KEY);
  } catch {
    /* Storage may be disabled. */
  }
  if (stored && (LANGS as string[]).includes(stored)) return stored as Lang;
  const browser = navigator.language.slice(0, 2);
  return (LANGS as string[]).includes(browser) ? (browser as Lang) : "ar";
}

type Route =
  | { page: "journey"; key: string }
  | { page: "console"; mode: ConsoleMode }
  | { page: "view"; view: PageView };

type PageView = "evaluation" | "about" | "not-found";

function readRoute(): Route {
  // The server answers every path with the app, so an unknown path is caught here.
  if (!["/", "/index.html"].includes(location.pathname)) return { page: "view", view: "not-found" };
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const first = parts[0] ?? "home";
  if (first === "console" && parts[1] === "replay") return { page: "journey", key: "demo" };
  if (first === "console" && parts[1])
    return { page: "console", mode: CONSOLE_MODES.find((x) => x === parts[1]) ?? "live" };
  if (first === "about" || first === "evaluation") return { page: "view", view: first };
  if (["home", "console", "analysis", "demo", "exercise"].includes(first))
    return { page: "journey", key: first };
  return { page: "view", view: "not-found" };
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [runId, setRunId] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem("aegis-analysis");
    } catch {
      return null;
    }
  });
  useEffect(() => {
    try {
      if (runId) sessionStorage.setItem("aegis-analysis", runId);
      else sessionStorage.removeItem("aegis-analysis");
    } catch {
      /* Keep the run in memory. */
    }
  }, [runId]);
  const [route, setRoute] = useState<Route>(readRoute);

  useEffect(() => {
    try {
      localStorage.setItem(LANGUAGE_KEY, lang);
    } catch {
      /* Keep language in memory. */
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  useEffect(() => {
    const site = SITE[lang];
    const t = STRINGS[lang];
    const view = route.page === "view" ? route.view : null;
    document.title =
      view === "evaluation"
        ? `${t.evaluationTitle} · AEGIS X`
        : view === "about"
          ? t.aboutTitle
          : view === "not-found"
            ? `${site.notFound.title} · AEGIS X`
            : `AEGIS X: ${words(lang)("report")}`;
  }, [lang, route]);

  useEffect(() => {
    const onHash = () => {
      const next = readRoute();
      setRoute(next);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return (
    <>
      <Journey lang={lang} setLang={setLang} page={route.page === "journey" ? route.key : "paused"} />
      {route.page === "console" && (
        <LoadBoundary key="console" lang={lang}>
          <Suspense
            fallback={<div className="route-loading" role="status" aria-label={SITE[lang].loading} />}
          >
            <Console lang={lang} setLang={setLang} mode={route.mode} runId={runId} setRunId={setRunId} />
          </Suspense>
        </LoadBoundary>
      )}
      {route.page === "view" && <PageShell lang={lang} setLang={setLang} view={route.view} />}
    </>
  );
}

/** Evaluation and About: the site header over a plain reading page. */
function PageShell({ lang, setLang, view }: { lang: Lang; setLang: (l: Lang) => void; view: PageView }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const site = SITE[lang];
  const t = STRINGS[lang];

  useEffect(() => {
    const close = () => setMenuOpen(false);
    window.addEventListener("hashchange", close);
    return () => window.removeEventListener("hashchange", close);
  }, []);

  return (
    <div className="page-shell">
      <header className="site-header">
        <button
          type="button"
          className="site-menu-button"
          aria-label={site.menu}
          onClick={() => setMenuOpen(true)}
          aria-expanded={menuOpen}
          aria-controls="site-menu"
        >
          <IconMenu />
          <span>{site.menu}</span>
        </button>
        <a href="#/" className="site-mark" aria-label={site.home}>
          <LogoMark size={28} />
          <span>AEGIS X</span>
        </a>
        <LanguageSwitch lang={lang} setLang={setLang} label={site.language} />
      </header>
      {menuOpen && <Menu lang={lang} copy={site} onClose={() => setMenuOpen(false)} />}
      <main className="page-shell-main">
        <LoadBoundary key={view} lang={lang}>
          <Suspense fallback={<div className="route-loading" role="status" aria-label={site.loading} />}>
            {view === "evaluation" ? (
              <EvaluationView t={t} lang={lang} />
            ) : view === "about" ? (
              <AboutView t={t} lang={lang} />
            ) : (
              <NotFoundView lang={lang} />
            )}
          </Suspense>
        </LoadBoundary>
      </main>
    </div>
  );
}
