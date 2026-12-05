import { useEffect, useState } from "react";
import { AboutView } from "./AboutView";
import { Console, type ConsoleMode } from "./Console";
import { EvaluationView } from "./EvaluationView";
import { type Lang, STRINGS } from "./i18n";
import { IconMenu } from "./icons";
import { LanguageSwitch, Menu, Site } from "./Landing";
import { LogoMark } from "./Logo";
import { LANGUAGE_KEY, SITE } from "./site";
import "./landing.css";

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
  | { page: "console"; mode: ConsoleMode; incident?: string }
  | { page: "view"; view: "evaluation" | "about" };

function readRoute(): Route {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts[0] === "console") {
    const mode = (CONSOLE_MODES as string[]).includes(parts[1] ?? "") ? (parts[1] as ConsoleMode) : "live";
    return mode === "replay" && parts[2] ? { page: "console", mode, incident: decodeURIComponent(parts[2]) } : { page: "console", mode };
  }
  if (parts[0] === "evaluation" || parts[0] === "about") return { page: "view", view: parts[0] };
  return { page: "site" };
}

function routeKey(r: Route): string {
  if (r.page === "console") return `console/${r.mode}/${r.incident ?? ""}`;
  if (r.page === "view") return r.view;
  return "site";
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
      <Console
        lang={lang}
        setLang={setLang}
        mode={route.mode}
        incident={route.incident}
        runId={runId}
        setRunId={setRunId}
      />
    );
  }
  if (route.page === "view") {
    return <PageShell lang={lang} setLang={setLang} view={route.view} />;
  }
  return <Site lang={lang} setLang={setLang} runId={runId} setRunId={setRunId} />;
}

/** Evaluation and About: the site header over a plain reading page. */
function PageShell({ lang, setLang, view }: { lang: Lang; setLang: (l: Lang) => void; view: "evaluation" | "about" }) {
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
        {view === "evaluation" ? <EvaluationView t={t} lang={lang} /> : <AboutView t={t} lang={lang} />}
      </main>
    </div>
  );
}
