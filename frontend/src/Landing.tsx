import { useEffect, useRef } from "react";
import type { Lang } from "./i18n";
import { IconGlobe, IconChevron, IconClose } from "./icons";
import { API_DOCS_URL, LANGUAGES, type SiteCopy } from "./site";
const LICENCES_URL = "/licences/index.html";

export function LanguageSwitch({
  lang,
  setLang,
  label,
}: {
  lang: Lang;
  setLang: (l: Lang) => void;
  label: string;
}) {
  return (
    <label className="site-languages" title={label}>
      <IconGlobe />
      <select value={lang} aria-label={label} onChange={(e) => setLang(e.target.value as Lang)}>
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code} lang={l.code}>
            {l.name}
          </option>
        ))}
      </select>
      <IconChevron />
    </label>
  );
}

export function Menu({ copy, onClose }: { lang: Lang; copy: SiteCopy; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    // Focus goes back to whatever opened the menu once it closes, on every page.
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    ref.current?.querySelector<HTMLElement>("button, a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close.current();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.classList.add("no-scroll");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("no-scroll");
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  const nav: { key: keyof SiteCopy["nav"]; href: string }[] = [
    { key: "console", href: "#/console" },
    { key: "evaluation", href: "#/evaluation" },
    { key: "city", href: "#/console/city" },
    { key: "about", href: "#/about" },
  ];
  const modes: { key: keyof SiteCopy["modeNames"]; href: string }[] = [
    { key: "replay", href: "#/console/replay" },
    { key: "whatIf", href: "#/console/what-if" },
    { key: "city", href: "#/console/city" },
    { key: "alerts", href: "#/console/alerts" },
  ];

  return (
    <div
      id="site-menu"
      className="site-menu"
      role="dialog"
      aria-modal="true"
      aria-label={copy.menu}
      ref={ref}
    >
      <div className="site-menu-top">
        <h2>{copy.menu}</h2>
        <button
          type="button"
          className="site-menu-button"
          onClick={onClose}
          aria-label={copy.closeMenu}
          title={copy.closeMenu}
        >
          <IconClose />
        </button>
      </div>
      <nav className="site-menu-nav" aria-label={copy.menu}>
        <ul>
          {nav.map((n) => (
            <li key={n.key}>
              <a href={n.href} aria-current={window.location.hash === n.href ? "page" : undefined}>
                {copy.nav[n.key]}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="site-menu-modes" role="group" aria-label={copy.nav.modes}>
        <h3>{copy.nav.modes}</h3>
        {modes.map((m) => (
          <a key={m.key} href={m.href} aria-current={window.location.hash === m.href ? "page" : undefined}>
            {copy.modeNames[m.key]}
          </a>
        ))}
      </div>
      <div className="site-menu-columns">
        <section>
          <h2>{copy.product}</h2>
          <p>{copy.productLine}</p>
        </section>
        <section>
          <h2>{copy.release}</h2>
          <p>
            <a href="#/about">
              {__APP_VERSION__} · {copy.releaseNotes}
            </a>
          </p>
        </section>
        <section>
          <h2>{copy.links}</h2>
          <ul>
            <li>
              <a href={API_DOCS_URL}>{copy.footerLinks.apiDocs}</a>
            </li>
            <li>
              <a href={LICENCES_URL} target="_blank" rel="noreferrer">
                {copy.footerLinks.licences}
              </a>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}

export function Placard({ un }: { un: string }) {
  return (
    <span className="site-placard" dir="ltr" aria-label={`UN ${un}`}>
      {un}
    </span>
  );
}
