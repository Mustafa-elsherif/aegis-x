import type { Lang } from "./i18n";
import { SITE } from "./site";
import "./pages.css";

/** Shown for any address the site does not have. */
export function NotFoundView({ lang }: { lang: Lang }) {
  const copy = SITE[lang].notFound;
  return (
    <div className="page">
      <header className="page-head not-found">
        <p className="not-found-code" aria-hidden="true">
          404
        </p>
        <h1>{copy.title}</h1>
        <p className="page-intro">{copy.body}</p>
        <p>
          <a className="site-action" href="/#/">
            {copy.back}
          </a>
        </p>
      </header>
    </div>
  );
}
