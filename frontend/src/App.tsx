import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { ConsoleMode } from "./Console";
import { type Lang, STRINGS } from "./i18n";
import { IconMenu } from "./icons";
import { LanguageSwitch, Menu, Site } from "./Landing";
import { LoadBoundary } from "./LoadBoundary";
import { LogoMark } from "./Logo";
import { startReferenceReplay } from "./replay";
import { LANGUAGE_KEY, SITE } from "./site";
import "./landing.css";

// The console carries the map engine and the reading pages carry long copy, so each
// loads on first visit instead of with the landing page.
const Console = lazy(() => import("./Console").then((m) => ({ default: m.Console })));
const AboutView = lazy(() => import("./AboutView").then((m) => ({ default: m.AboutView })));
const EvaluationView = lazy(() => import("./EvaluationView").then((m) => ({ default: m.EvaluationView })));
const NotFoundView = lazy(() => import("./NotFoundView").then((m) => ({ default: m.NotFoundView })));

const LANGS: Lang[] = ["ar", "en", "fr", "de", "it"];
const CONSOLE_MODES: ConsoleMode[] = ["replay", "what-if", "city", "alerts"];

function initialLang(): Lang {
  const stored = localStorage.getItem(LANGUAGE_KEY);
  if (stored && (LANGS as string[]).includes(stored)) return stored as Lang;
  const browser = navigator.language.slice(0, 2);
  return (LANGS as string[]).includes(browser) ? (browser as Lang) : "ar";
}

type Route =
  | { page: "site" }
  | { page: "demo" }
  | { page: "console"; mode: ConsoleMode; incident?: string }
  | { page: "view"; view: PageView };

type PageView = "evaluation" | "about" | "not-found";

function readRoute(): Route {
  // The server answers every path with the app, so an unknown path is caught here.
  if (!["/", "/index.html"].includes(location.pathname)) return { page: "view", view: "not-found" };
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts[0] === "console") {
    const mode = (CONSOLE_MODES as string[]).includes(parts[1] ?? "") ? (parts[1] as ConsoleMode) : "live";
    return mode === "replay" && parts[2] ? { page: "console", mode, incident: decodeURIComponent(parts[2]) } : { page: "console", mode };
  }
  if (parts[0] === "demo") return { page: "demo" };
  if (parts[0] === "evaluation" || parts[0] === "about") return { page: "view", view: parts[0] };
  return parts.length === 0 ? { page: "site" } : { page: "view", view: "not-found" };
}

function routeKey(r: Route): string {
  if (r.page === "console") return `console/${r.mode}/${r.incident ?? ""}`;
  if (r.page === "view") return r.view;
  return r.page;
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [runId, setRunId] = useState<string | null>(null);
  const [route, setRoute] = useState<Route>(readRoute);

  useEffect(() => {
    localStorage.setItem(LANGUAGE_KEY, lang);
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
            : `AEGIS X: ${site.positioning}`;
  }, [lang, route]);

  useEffect(() => {
    const onHash = () => {
      const next = readRoute();
      setRoute((prev) => {
        if (routeKey(prev) === routeKey(next)) return prev;
        if (prev.page !== next.page) window.scrollTo(0, 0);
        return next;
      });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  if (route.page === "console") {
    return (
      <LoadBoundary key={routeKey(route)} lang={lang}>
        <Suspense fallback={<div className="route-loading" role="status" aria-label={SITE[lang].loading} />}>
          <Console
            lang={lang}
            setLang={setLang}
            mode={route.mode}
            incident={route.incident}
            runId={runId}
            setRunId={setRunId}
          />
        </Suspense>
      </LoadBoundary>
    );
  }
  if (route.page === "demo") {
    return <DemoStart lang={lang} setRunId={setRunId} />;
  }
  if (route.page === "view") {
    return <PageShell lang={lang} setLang={setLang} view={route.view} />;
  }
  return <Site lang={lang} setLang={setLang} runId={runId} setRunId={setRunId} />;
}

/**
 * #/demo: one click from the landing page to a live replay of Al-Warraq. The first report
 * of the reference timeline starts a run and the console opens on it, so the eleven agents
 * plan the incident in front of the viewer.
 */
function DemoStart({ lang, setRunId }: { lang: Lang; setRunId: (id: string) => void }) {
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    startReferenceReplay("warraq-2026", lang)
      .then((id) => {
        setRunId(id);
        location.replace("#/console");
      })
      .catch(() => location.replace("#/console/replay/warraq-2026"));
  }, [lang, setRunId]);
  return <div className="route-loading" role="status" aria-label={SITE[lang].loading} />;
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
      {menuOpen && (
        <Menu
          lang={lang}
          copy={site}
          onClose={() => setMenuOpen(false)}
          onInside={() => {
            setMenuOpen(false);
            window.location.hash = "#/";
          }}
        />
      )}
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
