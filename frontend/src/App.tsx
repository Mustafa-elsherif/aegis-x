import { lazy, Suspense, useEffect, useLayoutEffect, useState } from "react";
import type { ConsoleMode } from "./Console";
import type { Lang } from "./i18n";
import { LoadBoundary } from "./LoadBoundary";

import { words } from "./words";
import { Journey } from "./Journey";
const LANGUAGE_KEY = "aegis-x-language";
import "./assistant.css";

// The console carries the map engine and the reading pages carry long copy, so each
// loads on first visit instead of with the landing page.
const Console = lazy(() => import("./Console").then((m) => ({ default: m.Console })));
const Reading = lazy(() => import("./Reading"));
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
  if (first === "console" && parts[1] && !["model", "live", ...CONSOLE_MODES].includes(parts[1]))
    return { page: "view", view: "not-found" };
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

  // Apply text direction before painting any translated controls.
  useLayoutEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(LANGUAGE_KEY, lang);
    } catch {
      /* Keep language in memory. */
    }
  }, [lang]);

  useEffect(() => {
    const t = words(lang);
    document.title =
      "AEGIS X · " +
      t(
        route.page === "view"
          ? route.view === "evaluation"
            ? "method"
            : "about"
          : route.page === "console"
            ? "intelligence"
            : route.key === "demo"
              ? "practice"
              : "situation",
      );
  }, [lang, route]);

  // WebKit can deliver the first hash change before passive effects run.
  useLayoutEffect(() => {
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
            fallback={<div className="route-loading" role="status" aria-label={words(lang)("loadingNow")} />}
          >
            <Console lang={lang} setLang={setLang} mode={route.mode} runId={runId} setRunId={setRunId} />
          </Suspense>
        </LoadBoundary>
      )}
      {route.page === "view" && (
        <LoadBoundary key={route.view} lang={lang}>
          <Suspense fallback={<p role="status">{words(lang)("loadingNow")}</p>}>
            <Reading lang={lang} setLang={setLang} view={route.view} />
          </Suspense>
        </LoadBoundary>
      )}
    </>
  );
}
