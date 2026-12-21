import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { words } from "./words";
import { type Lang, STRINGS } from "./i18n";
import { SITE } from "./site";
import { Masthead } from "./Surface";
import { LoadBoundary } from "./LoadBoundary";
const AboutView = lazy(() => import("./AboutView").then((m) => ({ default: m.AboutView })));
const EvaluationView = lazy(() => import("./EvaluationView").then((m) => ({ default: m.EvaluationView })));
const NotFoundView = lazy(() => import("./NotFoundView").then((m) => ({ default: m.NotFoundView })));
type PageView = "evaluation" | "about" | "not-found";
/** Evaluation and About: the site header over a plain reading page. */
export default function PageShell({
  lang,
  setLang,
  view,
}: {
  lang: Lang;
  setLang: (l: Lang) => void;
  view: PageView;
}) {
  const site = SITE[lang],
    t = STRINGS[lang];
  const body = useRef<HTMLDivElement>(null);
  const [index, update] = useState<HTMLElement[]>([]);
  useEffect(() => {
    const node = body.current!;
    const collect = () => update(Array.from(node.querySelectorAll<HTMLElement>("h2[id]")));
    const observer = new MutationObserver(collect);
    observer.observe(node, { subtree: true, childList: true, characterData: true });
    collect();
    return () => observer.disconnect();
  }, [view, lang]);
  return (
    <div className="page-shell">
      <Masthead lang={lang} setLang={setLang} page={view} />
      <main className="page-shell-main">
        {index.length > 1 && (
          <nav className="reading-index" aria-label={words(lang)("contents")}>
            <strong>{words(lang)("contents")}</strong>
            {index.map((h) => (
              <button
                key={h.id}
                onClick={() => {
                  h.tabIndex = -1;
                  h.focus({ preventScroll: true });
                  h.scrollIntoView({ block: "start" });
                }}
              >
                {h.textContent}
              </button>
            ))}
          </nav>
        )}
        <div ref={body} className="reading-body">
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
        </div>
      </main>
    </div>
  );
}
