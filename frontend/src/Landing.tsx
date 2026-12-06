import { type ReactNode, type RefObject, useCallback, useEffect, useRef, useState } from "react";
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
import { IconArrow, IconBack, IconClose, IconForward, IconMenu, IconPause, IconPlay } from "./icons";
import { LogoMark } from "./Logo";
import {
  API_DOCS_URL,
  CALL_SIGNS,
  type CapabilityKey,
  DIALECT,
  formatDate,
  GITHUB_URL,
  INCIDENTS,
  type InsideFilter,
  LANGUAGES,
  SITE,
  type SiteCopy,
  TOOL_TAGS,
} from "./site";
import roadsUrl from "./assets/warraq-roads.svg";

const TEAM = ["Mustafa Nabil Abdelraheem", "Mahmoud Hesham", "Hazem Hisham Ibrahim", "Malak Tamer", "Yassin Osama"];
const SUPERVISOR = "Dr. Nehal Anees";
const LICENCES_URL = `${GITHUB_URL}/tree/main/frontend/public/licences`;
const CAPABILITY_ORDER: CapabilityKey[] = ["replay", "agents", "whatIf", "city", "dialect", "photo", "guardian"];
const FILTERS: InsideFilter[] = ["all", "agents", "modes", "tools", "evaluation", "data", "deployment"];

export function useReducedMotion(): boolean {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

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
  const reduced = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationRun | null>(null);
  const [city, setCity] = useState<CityProfile | null>(null);
  const [vision, setVision] = useState<VisionCard | null>(null);
  const [filter, setFilter] = useState<InsideFilter>("all");
  const menuButton = useRef<HTMLButtonElement>(null);
  const insideRef = useRef<HTMLElement>(null);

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

  const showInside = (f: InsideFilter) => {
    setMenuOpen(false);
    setFilter(f);
    insideRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <div className="site">
      <header className="site-header">
        <button
          ref={menuButton}
          type="button"
          className="site-menu-button"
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

      {menuOpen && <Menu lang={lang} copy={copy} onClose={closeMenu} onInside={showInside} />}

      <main>
        <Stage lang={lang} copy={copy} reduced={reduced} evaluation={evaluation} city={city} vision={vision} />
        <Statement copy={copy} reduced={reduced} />
        <Incidents lang={lang} copy={copy} />
        <Inside
          lang={lang}
          copy={copy}
          filter={filter}
          setFilter={setFilter}
          evaluation={evaluation}
          sectionRef={insideRef}
        />
      </main>

      <Footer copy={copy} />
      <AskAegis lang={lang} runId={runId} onRun={setRunId} />
    </div>
  );
}

export function LanguageSwitch({ lang, setLang, label }: { lang: Lang; setLang: (l: Lang) => void; label: string }) {
  return (
    <div className="site-languages" role="group" aria-label={label}>
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          aria-pressed={lang === l.code}
          className={lang === l.code ? "is-on" : ""}
          onClick={() => setLang(l.code)}
        >
          {l.name}
        </button>
      ))}
    </div>
  );
}

export function Menu({
  lang,
  copy,
  onClose,
  onInside,
}: {
  lang: Lang;
  copy: SiteCopy;
  onClose: () => void;
  onInside: (f: InsideFilter) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("button, a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.classList.add("no-scroll");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("no-scroll");
    };
  }, [onClose]);

  const nav: { key: keyof SiteCopy["nav"]; href?: string; filter?: InsideFilter }[] = [
    { key: "console", href: "#/console" },
    { key: "modes", filter: "modes" },
    { key: "agents", filter: "agents" },
    { key: "evaluation", href: "#/evaluation" },
    { key: "city", href: "#/console/city" },
    { key: "deployment", filter: "deployment" },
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
        <button type="button" className="site-menu-button" onClick={onClose}>
          <IconClose />
          <span>{copy.closeMenu}</span>
        </button>
      </div>
      <nav className="site-menu-nav">
        <ul>
          {nav.map((n) => (
            <li key={n.key}>
              {n.href ? (
                <a href={n.href}>{copy.nav[n.key]}</a>
              ) : (
                <button type="button" onClick={() => onInside(n.filter ?? "all")}>
                  {copy.nav[n.key]}
                </button>
              )}
            </li>
          ))}
        </ul>
      </nav>
      <div className="site-menu-modes" role="group" aria-label={copy.nav.modes}>
        {modes.map((m) => (
          <a key={m.key} href={m.href} className="site-pill">
            {copy.modeNames[m.key]}
          </a>
        ))}
      </div>
      <ul className="site-menu-incidents">
        {INCIDENTS.slice(0, 3).map((inc) => (
          <li key={inc.id}>
            <a href={`#/console/replay/${inc.id}`}>
              <Placard un={inc.un} />
              <span className="site-menu-place">{copy.incidents[inc.id].place}</span>
              <span className="site-meta">{formatDate(inc.date, lang)}</span>
            </a>
          </li>
        ))}
      </ul>
      <div className="site-menu-columns">
        <section>
          <h2>{copy.team}</h2>
          <ul>
            {TEAM.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2>{copy.supervisor}</h2>
          <p>{SUPERVISOR}</p>
          <p className="site-meta">{copy.supervisorRole}</p>
        </section>
        <section>
          <h2>{copy.institution}</h2>
          <p>{copy.institutionName}</p>
        </section>
        <section>
          <h2>{copy.links}</h2>
          <ul>
            <li>
              <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                {copy.footerLinks.github}
              </a>
            </li>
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
    <span className="site-placard" aria-label={`UN ${un}`}>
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
    case "replay":
      return <img src={roadsUrl} alt="" loading="lazy" className="site-tile-roads" />;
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
    case "dialect":
      return (
        <div className="site-tile-data" lang="ar" dir="rtl">
          <p className="site-tile-quote">{DIALECT.suggestions?.[0]}</p>
          <p className="site-tile-note">{DIALECT.line}</p>
        </div>
      );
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

function DriftRow({
  label,
  reverse,
  paused,
  reduced,
  children,
  after,
}: {
  label: string;
  reverse: boolean;
  paused: boolean;
  reduced: boolean;
  children: ReactNode;
  after?: ReactNode;
}) {
  return (
    <div
      className={`site-drift ${reverse ? "is-reverse" : ""} ${paused ? "is-paused" : ""} ${reduced ? "is-static" : ""}`}
      role="region"
      aria-label={label}
      tabIndex={reduced ? 0 : undefined}
    >
      <div className="site-track">
        <ul>{children}</ul>
        {!reduced && (
          <ul aria-hidden="true" inert>
            {children}
          </ul>
        )}
      </div>
      {after}
    </div>
  );
}

function Stage({
  lang,
  copy,
  reduced,
  evaluation,
  city,
  vision,
}: {
  lang: Lang;
  copy: SiteCopy;
  reduced: boolean;
  evaluation: EvaluationRun | null;
  city: CityProfile | null;
  vision: VisionCard | null;
}) {
  const [paused, setPaused] = useState(false);
  return (
    <section className="site-stage" aria-label={copy.driftLabel}>
      <DriftRow label={copy.driftLabel} reverse={false} paused={paused} reduced={reduced}>
        {CAPABILITY_ORDER.map((k) => (
          <li key={k} className="site-tile">
            <div className="site-tile-media">
              <CapabilityVisual
                k={k}
                lang={lang}
                copy={copy}
                evaluation={evaluation}
                city={city}
                vision={vision}
              />
            </div>
            <p className="site-tile-label">
              <span className="site-meta">{copy.capabilities[k].label}</span>
              <span>{copy.capabilities[k].name}</span>
            </p>
          </li>
        ))}
      </DriftRow>
      <DriftRow
        label={copy.toolsLabel}
        reverse
        paused={paused}
        reduced={reduced}
        after={
          !reduced && (
            <button
              type="button"
              className="site-drift-toggle"
              onClick={() => setPaused((p) => !p)}
              aria-pressed={paused}
              aria-label={paused ? copy.play : copy.pause}
            >
              {paused ? <IconPlay /> : <IconPause />}
            </button>
          )
        }
      >
        {TOOL_TAGS.map((tool) => (
          <li key={tool} className="site-tool">
            <code>{tool}</code>
            <span>{copy.tools[tool]}</span>
          </li>
        ))}
      </DriftRow>
    </section>
  );
}

function Statement({ copy, reduced }: { copy: SiteCopy; reduced: boolean }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = copy.statement.split(/\s+/);
  const [lit, setLit] = useState(reduced ? words.length : 0);

  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const progress = (vh * 0.85 - rect.top) / (rect.height + vh * 0.35);
      setLit(Math.max(0, Math.min(words.length, Math.ceil(progress * words.length))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [reduced, words.length]);

  const shown = reduced ? words.length : lit;
  return (
    <section className="site-statement">
      <p ref={ref} className="site-statement-text" aria-label={copy.statement}>
        {words.map((w, i) => (
          <span key={i} aria-hidden="true" className={i < shown ? "is-lit" : ""}>
            {w}{" "}
          </span>
        ))}
      </p>
      <p className="site-mission">{copy.mission}</p>
    </section>
  );
}

function Incidents({ lang, copy }: { lang: Lang; copy: SiteCopy }) {
  const [index, setIndex] = useState(0);
  const n = INCIDENTS.length;
  const at = (offset: number) => INCIDENTS[(index + offset + n) % n];

  return (
    <section className="site-incidents" aria-labelledby="site-incidents-title">
      <h2 id="site-incidents-title" className="site-section-title">
        {copy.incidentsTitle}
      </h2>
      <div className="site-carousel">
        <button type="button" className="site-round" onClick={() => setIndex((i) => (i - 1 + n) % n)} aria-label={copy.previous}>
          <IconBack />
        </button>
        <ol className="site-carousel-track" aria-live="polite">
          {[-1, 0, 1].map((offset) => {
            const inc = at(offset);
            const text = copy.incidents[inc.id];
            return (
              <li
                key={`${inc.id}-${offset}`}
                className={`site-incident ${offset === 0 ? "is-current" : "is-side"}`}
                aria-hidden={offset !== 0}
              >
                <div className="site-incident-head">
                  <Placard un={inc.un} />
                  <div>
                    <h3>{text.place}</h3>
                    <p className="site-meta">{formatDate(inc.date, lang)}</p>
                  </div>
                </div>
                <p className="site-incident-deaths">{copy.deaths(formatNumber(inc.deaths, lang))}</p>
                <h4 className="site-meta">{copy.wouldHave}</h4>
                <p>{text.did}</p>
                {offset === 0 && (
                  <a className="site-link" href={`#/console/replay/${inc.id}`}>
                    {copy.capabilities.replay.label} <IconArrow />
                  </a>
                )}
              </li>
            );
          })}
        </ol>
        <button type="button" className="site-round" onClick={() => setIndex((i) => (i + 1) % n)} aria-label={copy.next}>
          <IconForward />
        </button>
      </div>
      <div className="site-start">
        <div>
          <h3>{copy.startCity}</h3>
          <p>{copy.startCityBody}</p>
        </div>
        <a className="site-action" href="#/console/city">
          {copy.startCity} <IconArrow />
        </a>
      </div>
    </section>
  );
}

function Inside({
  lang,
  copy,
  filter,
  setFilter,
  evaluation,
  sectionRef,
}: {
  lang: Lang;
  copy: SiteCopy;
  filter: InsideFilter;
  setFilter: (f: InsideFilter) => void;
  evaluation: EvaluationRun | null;
  sectionRef: RefObject<HTMLElement | null>;
}) {
  const figure = (key: string): string | null => {
    if (!evaluation) return null;
    const s = evaluation.summary;
    if (key === "speed") return `${formatNumber(s.avg_latency_s, lang, 1)} s`;
    if (key === "safety") return `${formatNumber(gatesPassed(evaluation), lang)} / ${formatNumber(evaluation.results.length, lang)}`;
    if (key === "class") return `${formatNumber(s.classification_correct, lang)} / ${formatNumber(s.classification_total, lang)}`;
    if (key === "agents") return formatNumber(CALL_SIGNS.length, lang);
    return null;
  };
  const items = copy.inside.filter((i) => filter === "all" || i.filter === filter);

  return (
    <section className="site-inside" ref={sectionRef} aria-labelledby="site-inside-title">
      <div className="site-inside-head">
        <h2 id="site-inside-title" className="site-section-title">
          {copy.insideTitle}
        </h2>
        <p className="site-lead">{copy.insideLead}</p>
      </div>
      <div className="site-filters" role="group" aria-label={copy.insideTitle}>
        {FILTERS.map((f) => (
          <button key={f} type="button" aria-pressed={filter === f} className={filter === f ? "is-on" : ""} onClick={() => setFilter(f)}>
            {copy.filters[f]}
          </button>
        ))}
      </div>
      <ul className="site-masonry">
        {items.map((item) => {
          const value = item.key === "agents" ? formatNumber(CALL_SIGNS.length, lang) : figure(item.key);
          return (
            <li key={item.key} className={`site-card site-card-${item.filter}`}>
              <span className="site-meta">{copy.filters[item.filter]}</span>
              {value && <p className="site-card-figure">{value}</p>}
              <h3>{item.title}</h3>
              <p>{item.body}</p>
              {item.key === "tools" && (
                <p className="site-card-tags">
                  {TOOL_TAGS.map((t) => (
                    <code key={t}>{t}</code>
                  ))}
                </p>
              )}
              {item.key === "deploy" && (
                <a className="site-link" href={API_DOCS_URL}>
                  {copy.footerLinks.apiDocs} <IconArrow />
                </a>
              )}
            </li>
          );
        })}
      </ul>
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
      <p className="site-meta">{copy.institutionName}</p>
      <p className="site-meta">
        {copy.supervisor}: {SUPERVISOR}
      </p>
      <ul className="site-footer-links">
        <li>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer">
            {copy.footerLinks.github}
          </a>
        </li>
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
