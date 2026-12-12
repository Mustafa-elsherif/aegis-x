import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import {
  type CityProfile,
  type EvaluationRun,
  type VisionCard,
  getCity,
  getEvaluation,
  getReferenceIncidents,
  getVisionModel,
} from "./api";
import { AskAegis } from "./AskAegis";
import { formatNumber, type Lang, STRINGS } from "./i18n";
import { IconArrow, IconChevron, IconClose, IconGlobe, IconMenu, IconPlay } from "./icons";
import { LogoMark } from "./Logo";
import {
  API_DOCS_URL,
  CALL_SIGNS,
  type CapabilityKey,
  DIALECT,
  formatDate,
  INCIDENTS,
  LANGUAGES,
  SITE,
  type SiteCopy,
} from "./site";
import roadsUrl from "./assets/warraq-roads.svg";

const LICENCES_URL = "/licences/index.html";
const CAPABILITY_ORDER: CapabilityKey[] = ["agents", "whatIf", "city", "dialect", "photo"];

/** Runs that passed every gate, counted from the evaluation record. */
function gatesPassed(run: EvaluationRun): number {
  return run.results.filter((r) => {
    const statuses = Object.values(r.gate_statuses);
    return statuses.length > 0 && statuses.every((s) => s === "pass");
  }).length;
}

export function Site({
  lang,
  setLang,
  runId,
  setRunId,
}: {
  lang: Lang;
  setLang: (lang: Lang) => void;
  runId: string | null;
  setRunId: (id: string | null) => void;
}) {
  const copy = SITE[lang];
  const [menuOpen, setMenuOpen] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationRun | null>(null);
  const [city, setCity] = useState<CityProfile | null>(null);
  const [vision, setVision] = useState<VisionCard | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let live = true;
    getEvaluation()
      .then((run) => live && setEvaluation(run))
      .catch(() => undefined);
    getVisionModel()
      .then((m) => live && m.available && setVision(m.card))
      .catch(() => undefined);
    getReferenceIncidents()
      .then((list) => {
        const warraq = list.find((i) => i.id === "warraq-2026");
        return warraq ? getCity(warraq.location.lat, warraq.location.lon) : null;
      })
      .then((profile) => live && profile && setCity(profile))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    menuButton.current?.focus();
  }, []);

  return (
    <div className="site">
      <header className="site-header">
        <button
          ref={menuButton}
          type="button"
          className="site-menu-button"
          aria-label={copy.menu}
          onClick={() => setMenuOpen(true)}
          aria-expanded={menuOpen}
          aria-controls="site-menu"
        >
          <IconMenu />
          <span>{copy.menu}</span>
        </button>
        <a href="#/" className="site-mark" aria-label={copy.home}>
          <LogoMark size={32} />
          <span>AEGIS X</span>
        </a>
        <LanguageSwitch lang={lang} setLang={setLang} label={copy.language} />
      </header>

      {menuOpen && <Menu lang={lang} copy={copy} onClose={closeMenu} />}

      <div className="site-reading">
        <main className="site-main">
          <Hero copy={copy} />
          <Stats lang={lang} copy={copy} evaluation={evaluation} />
          <Capabilities lang={lang} copy={copy} evaluation={evaluation} city={city} vision={vision} />
          <Incidents lang={lang} copy={copy} />
        </main>

        <Footer copy={copy} />
      </div>
      <AskAegis lang={lang} runId={runId} onRun={setRunId} />
    </div>
  );
}

export function LanguageSwitch({ lang, setLang, label }: { lang: Lang; setLang: (l: Lang) => void; label: string }) {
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

export function Menu({
  lang,
  copy,
  onClose,
}: {
  lang: Lang;
  copy: SiteCopy;
  onClose: () => void;
}) {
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
    <div id="site-menu" className="site-menu" role="dialog" aria-modal="true" aria-label={copy.menu} ref={ref}>
      <div className="site-menu-top">
        <h2>{copy.menu}</h2>
        <button type="button" className="site-menu-button" onClick={onClose} aria-label={copy.closeMenu} title={copy.closeMenu}>
          <IconClose />
        </button>
      </div>
      <nav className="site-menu-nav" aria-label={copy.menu}>
        <ul>
          {nav.map((n) => (
            <li key={n.key}>
              <a href={n.href} aria-current={window.location.hash === n.href ? "page" : undefined}>{copy.nav[n.key]}</a>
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
      <section className="site-menu-replays">
        <h3>{copy.incidentsTitle}</h3>
        <ul className="site-menu-incidents">
          {INCIDENTS.map((inc) => (
            <li key={inc.id}>
              <a href={`#/console/replay/${inc.id}`}>
                <Placard un={inc.un} />
                <span className="site-menu-place">{copy.incidents[inc.id].place}</span>
                <span className="site-meta">{formatDate(inc.date, lang)}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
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

function CapabilityVisual({
  k,
  lang,
  copy,
  evaluation,
  city,
  vision,
}: {
  k: CapabilityKey;
  lang: Lang;
  copy: SiteCopy;
  evaluation: EvaluationRun | null;
  city: CityProfile | null;
  vision: VisionCard | null;
}): ReactNode {
  switch (k) {
    case "agents":
      return (
        <div className="site-tile-data">
          <ul className="site-tile-signs">
            {CALL_SIGNS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <p className="site-tile-note">{copy.agentsNote}</p>
        </div>
      );
    case "whatIf":
      return (
        <div className="site-tile-data">
          <p className="site-tile-figures">
            <span>
              <strong>{formatNumber(21, lang)}</strong>
              <em className="status-conflicting">{STRINGS[lang].status.conflicting}</em>
            </span>
            <IconArrow />
            <span>
              <strong>{formatNumber(39, lang)}</strong>
              <em className="status-confirmed">{STRINGS[lang].status.confirmed}</em>
            </span>
          </p>
          <p className="site-tile-note">{copy.whatIfNote}</p>
        </div>
      );
    case "city":
      return (
        <div className="site-tile-data">
          {city ? (
            <p className="site-tile-figures">
              <span>
                <strong>{formatNumber(city.road_segments, lang)}</strong>
                <em>{copy.cityRoads}</em>
              </span>
              <span>
                <strong>{formatNumber(city.hospital_count, lang)}</strong>
                <em>{copy.cityHospitals}</em>
              </span>
            </p>
          ) : (
            <p className="site-tile-mono">OSMnx, NetworkX</p>
          )}
          <p className="site-tile-note">{city ? copy.cityTwin : ""}</p>
        </div>
      );
    case "dialect": {
      /* Egyptian Arabic only when Arabic is the selected language; otherwise that language's own example. */
      const egyptian = lang === "ar";
      const quote = (egyptian ? DIALECT.suggestions?.[0] : undefined) ?? copy.ask.suggestions[0];
      const note = (egyptian ? DIALECT.line : undefined) ?? copy.ask.line;
      return (
        <div className="site-tile-data" {...(egyptian ? { lang: "ar-EG", dir: "rtl" as const } : {})}>
          <p className="site-tile-quote">{quote}</p>
          <p className="site-tile-note">{note}</p>
        </div>
      );
    }
    case "photo":
      return (
        <div className="site-tile-data">
          {vision ? (
            <p className="site-tile-figures">
              <span>
                <strong>{formatNumber(vision.per_class.smoke?.map50 ?? vision.map50, lang, 2)}</strong>
                <em>{copy.photoSmoke}</em>
              </span>
              <span>
                <strong>{formatNumber(vision.per_class.fire?.map50 ?? vision.map50, lang, 2)}</strong>
                <em>{copy.photoFire}</em>
              </span>
            </p>
          ) : (
            <p className="site-tile-mono">AEGIS-VISION</p>
          )}
          <p className="site-tile-note">{vision ? copy.photoNote : ""}</p>
        </div>
      );
    case "guardian":
      return (
        <div className="site-tile-data">
          {evaluation ? (
            <p className="site-tile-figures">
              <span>
                <strong>
                  {formatNumber(gatesPassed(evaluation), lang)} / {formatNumber(evaluation.results.length, lang)}
                </strong>
              </span>
            </p>
          ) : (
            <p className="site-tile-mono">AEGIS-GUARDIAN</p>
          )}
          <p className="site-tile-note">{copy.guardianNote}</p>
        </div>
      );
  }
}

function Hero({ copy }: { copy: SiteCopy }) {
  return (
    <section className="site-hero" aria-labelledby="site-hero-title">
      <p className="site-eyebrow">{copy.productLine}</p>
      <h1 id="site-hero-title" className="site-hero-title">
        {copy.positioning}
      </h1>
      <p className="site-hero-body">{copy.demoBody}</p>
      <div className="site-hero-actions">
        <a className="site-action site-action--lead" href="#/console">
          {copy.liveReport} <IconArrow />
        </a>
        <a className="site-action site-action--quiet" href="#/demo">
          <IconPlay />
          {copy.demo}
        </a>
      </div>
      <figure className="site-reference">
        <img src={roadsUrl} alt="" loading="lazy" className="site-tile-roads" />
        <figcaption>
          <span>{copy.incidents["warraq-2026"].place}</span>
          <span>{copy.capabilities.replay.name}</span>
        </figcaption>
      </figure>
    </section>
  );
}

function Stats({ lang, copy, evaluation }: { lang: Lang; copy: SiteCopy; evaluation: EvaluationRun | null }) {
  const s = evaluation?.summary;
  const items: { key: keyof SiteCopy["stats"]; value: string | null }[] = [
    { key: "agents", value: formatNumber(CALL_SIGNS.length, lang) },
    { key: "speed", value: s ? `${formatNumber(s.avg_latency_s, lang, 1)} ${copy.secondsShort}` : null },
    {
      key: "gates",
      value: evaluation ? `${formatNumber(gatesPassed(evaluation), lang)} / ${formatNumber(evaluation.results.length, lang)}` : null,
    },
    { key: "languages", value: formatNumber(LANGUAGES.length, lang) },
  ];
  return (
    <section className="site-stats" aria-label={copy.statsLabel}>
      <dl>
        {items.map((i) => (
          <div key={i.key}>
            <dt>{copy.stats[i.key]}</dt>
            <dd dir={i.key === "gates" ? "ltr" : undefined}>{i.value ?? <span className="skeleton skeleton-figure" aria-hidden="true" />}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Capabilities({
  lang,
  copy,
  evaluation,
  city,
  vision,
}: {
  lang: Lang;
  copy: SiteCopy;
  evaluation: EvaluationRun | null;
  city: CityProfile | null;
  vision: VisionCard | null;
}) {
  return (
    <section className="site-section" aria-labelledby="site-capabilities-title">
      <h2 id="site-capabilities-title" className="site-section-title">
        {copy.capabilitiesTitle}
      </h2>
      <ul className="site-grid">
        {CAPABILITY_ORDER.map((k) => (
          <li key={k} className="site-tile">
            <div className="site-tile-media">
              <CapabilityVisual k={k} lang={lang} copy={copy} evaluation={evaluation} city={city} vision={vision} />
            </div>
            <p className="site-tile-label">
              <span className="site-meta">{copy.capabilities[k].label}</span>
              <span>{copy.capabilities[k].name}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Incidents({ lang, copy }: { lang: Lang; copy: SiteCopy }) {
  return (
    <section className="site-section" aria-labelledby="site-incidents-title">
      <h2 id="site-incidents-title" className="site-section-title">
        {copy.incidentsTitle}
      </h2>
      <ul className="site-incidents">
        {INCIDENTS.map((inc) => {
          const text = copy.incidents[inc.id];
          return (
            <li key={inc.id} className="site-incident">
              <div className="site-incident-head">
                <Placard un={inc.un} />
                <div>
                  <h3>{text.place}</h3>
                  <p className="site-meta">
                    {formatDate(inc.date, lang)} · {copy.deaths(formatNumber(inc.deaths, lang))}
                  </p>
                </div>
              </div>
              <p className="site-incident-did">{text.did}</p>
              <a className="site-link" href={`#/console/replay/${inc.id}`}>
                {copy.replayIncident} <IconArrow />
              </a>
            </li>
          );
        })}
      </ul>
      <div className="site-start">
        <div>
          <h3>{copy.startCity}</h3>
          <p>{copy.startCityBody}</p>
        </div>
        <a className="site-action site-action--quiet" href="#/console/city">
          {copy.startCity} <IconArrow />
        </a>
      </div>
    </section>
  );
}

function Footer({ copy }: { copy: SiteCopy }) {
  return (
    <footer className="site-footer">
      <div className="site-footer-mark">
        <LogoMark size={28} />
        <span>AEGIS X</span>
      </div>
      <p className="site-meta">{copy.productLine}</p>
      <p className="site-meta">
        <a href="#/about">
          {copy.release} {__APP_VERSION__}
        </a>
      </p>
      <ul className="site-footer-links">
        <li>
          <a href={API_DOCS_URL}>{copy.footerLinks.apiDocs}</a>
        </li>
        <li>
          <a href={LICENCES_URL} target="_blank" rel="noreferrer">
            {copy.footerLinks.licences}
          </a>
        </li>
      </ul>
    </footer>
  );
}
