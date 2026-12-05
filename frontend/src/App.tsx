import { useEffect, useState } from "react";
import type { Lang } from "./i18n";
import { Operations, type OperationsView } from "./Operations";
import { Site } from "./Landing";
import { LANGUAGE_KEY } from "./site";
import "./landing.css";

const LANGS: Lang[] = ["ar", "en", "fr", "de", "it"];

function initialLang(): Lang {
  const stored = localStorage.getItem(LANGUAGE_KEY);
  if (stored && (LANGS as string[]).includes(stored)) return stored as Lang;
  const browser = navigator.language.slice(0, 2);
  return (LANGS as string[]).includes(browser) ? (browser as Lang) : "ar";
}

type Route = { page: "site" } | { page: "operations"; view: OperationsView };

function readRoute(): Route {
  const path = location.hash.replace(/^#\/?/, "").split("/")[0];
  if (path === "console" || path === "evaluation" || path === "about") return { page: "operations", view: path };
  return { page: "site" };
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
        const changed = prev.page !== next.page || (prev.page === "operations" && next.page === "operations" && prev.view !== next.view);
        if (changed) window.scrollTo(0, 0);
        return changed ? next : prev;
      });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  if (route.page === "site") {
    return <Site lang={lang} setLang={setLang} runId={runId} setRunId={setRunId} />;
  }
  return (
    <Operations
      lang={lang}
      setLang={setLang}
      view={route.view}
      runId={runId}
      setRunId={setRunId}
      onNavigate={(view) => {
        location.hash = `#/${view}`;
      }}
    />
  );
}
