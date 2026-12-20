import { words } from "./words";
import { useRef, useState, type KeyboardEvent } from "react";
import { type AlertMessage, type CommunicationsPackage } from "./api";
import { type Lang, type Strings, withoutIds } from "./i18n";
import { smsSize } from "./sms";

interface AlertsPanelProps {
  comms: CommunicationsPackage;
  lang: Lang;
  t: Strings;
}

// Each alert language is named in itself, so a reader finds their own.
const LANGUAGE_NAMES: Record<string, string> = {
  ar: "العربية",
  "ar-EG": "مصري",
  en: "English",
  fr: "Français",
  de: "Deutsch",
  it: "Italiano",
};

function CopyButton({ text, t }: { text: string; t: Strings }) {
  const [copied, setCopied] = useState(false);
  if (typeof navigator === "undefined" || !navigator.clipboard) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return (
    <button type="button" className="alert-copy" onClick={copy} aria-live="polite">
      {copied ? t.alertCopied : t.alertCopy}
    </button>
  );
}

function PublicAlert({ alert, t, lang }: { alert: AlertMessage; t: Strings; lang: Lang }) {
  const w = words(lang);
  const [draft, edit] = useState(alert.body);
  const [approved, approve] = useState(false);
  const clean = (s: string) =>
    s
      .replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) % 16))
      .trim()
      .replace(/\s+/g, " ");
  const source = clean(alert.body),
    candidate = clean(draft);
  const negative = (s: string) =>
    s
      .toLowerCase()
      .match(/(?<!\p{L})(?:لا|مش|ممنوع|ما|not|don't|never|ne|pas|nicht|kein|non|mai)(?!\p{L})/gu)
      ?.join();
  const numbers = (s: string) => s.match(/\d+(?:[.,:]\d+)*(?:\s*(?:km|m|kg|s|min|متر|كم|دقيقة))?/giu)?.join();
  const issue =
    source !== candidate
      ? negative(source) !== negative(candidate)
        ? w("alertNegation")
        : numbers(source) !== numbers(candidate)
          ? w("alertNumbers")
          : w("alertChanged")
      : "";

  const sms = alert.channel === "sms" ? smsSize(alert.body) : null;
  return (
    <article className="alert-card">
      <header className="alert-card-head">
        <span className="alert-channel" dir="ltr">
          {alert.channel.toUpperCase()}
        </span>
        <span className="alert-meta" dir="ltr">
          {sms
            ? `${sms.encoding} · ${sms.units} / ${sms.encoding === "GSM-7" ? 160 : 70}`
            : `${alert.body.length} ${t.characters}`}
        </span>
        {sms && (
          <span className="alert-meta">
            {t.smsParts} {sms.parts}
          </span>
        )}
        {approved && !issue && alert.source_ledger_ids.length > 0 && <CopyButton text={draft} t={t} />}
      </header>
      <p className="alert-text" dir="auto">
        {alert.body}
      </p>
      <details className="ax-alert-review">
        <summary>{w("alertCheck")}</summary>
        <small dir="ltr">{alert.source_ledger_ids.join(" · ") || "—"}</small>
        <textarea
          aria-label={w("proposal")}
          dir="auto"
          lang={alert.lang}
          value={draft}
          maxLength={2000}
          onChange={(e) => {
            edit(e.target.value);
            approve(false);
          }}
        />
        {issue ? (
          <p role="alert">
            {issue}
            {issue !== w("alertChanged") ? " · " + w("alertChanged") : ""}
          </p>
        ) : (
          <label>
            <input
              type="checkbox"
              checked={approved}
              disabled={!alert.source_ledger_ids.length}
              onChange={(e) => approve(e.target.checked)}
            />{" "}
            {w("alertSign")}
          </label>
        )}
        <button
          className="alert-copy"
          onClick={() => {
            edit(alert.body);
            approve(false);
          }}
        >
          {w("reset")}
        </button>
      </details>
    </article>
  );
}

export function AlertsPanel({ comms, lang, t }: AlertsPanelProps) {
  // Default to the interface language. Keep each public variant separately reviewable.
  const mine = (code: string) => code === lang || code.startsWith(`${lang}-`);
  const picked = comms.public_alerts;
  const byLang = new Map<string, AlertMessage[]>();
  for (const alert of picked) {
    byLang.set(alert.lang, [...(byLang.get(alert.lang) ?? []), alert]);
  }
  const brief = comms.commander_brief.find((b) => mine(b.lang)) ?? comms.commander_brief[0];
  const langs = Array.from(byLang.keys());
  const [chosen, setChosen] = useState<string | null>(null);
  const active = chosen && byLang.has(chosen) ? chosen : byLang.has(lang) ? lang : langs[0];
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const i = langs.indexOf(active);
    const step = { ArrowRight: 1, ArrowLeft: -1, Home: -i, End: langs.length - 1 - i }[event.key];
    if (step === undefined || i < 0) return;
    event.preventDefault();
    // The tab row follows reading direction, so the arrows do too.
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const arrow = event.key.startsWith("Arrow");
    const next = (i + (arrow && rtl ? -step : step) + langs.length) % langs.length;
    setChosen(langs[next]);
    tabs.current[next]?.focus();
  };

  return (
    <section className="alerts-panel" aria-labelledby="alerts-title">
      <h2 id="alerts-title">{t.alertsTitle}</h2>
      <p>
        {words(lang)("alertNotice")} · <bdi>{comms.ledger_id}</bdi>
      </p>
      <div className="alerts-brief">
        <h3>{t.commanderBrief}</h3>
        {brief && (
          <article className="alert-card">
            <header className="alert-card-head">
              <span className="alert-subject" dir="auto">
                {withoutIds(brief.subject ?? "")}
              </span>
              <CopyButton text={brief.body} t={t} />
            </header>
            <div className="alert-text" lang={brief.lang} dir={brief.lang.startsWith("ar") ? "rtl" : "ltr"}>
              {/* Style existing line breaks only. CopyButton receives the untouched body. */}
              {withoutIds(brief.body)
                .split(/(\n+)/)
                .map((line, i) =>
                  line.startsWith("\n") ? (
                    line
                  ) : (
                    <span key={i} className={line.endsWith(":") ? "brief-heading" : undefined}>
                      {line}
                    </span>
                  ),
                )}
            </div>
          </article>
        )}
      </div>

      <div className="alerts-public">
        <h3>{t.publicAlerts}</h3>
        {langs.length > 1 && (
          <div className="alerts-tabs" role="tablist" aria-label={t.publicAlerts} onKeyDown={onKey}>
            {langs.map((code, i) => (
              <button
                key={code}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`alerts-tab-${code}`}
                aria-selected={code === active}
                aria-controls={`alerts-panel-${code}`}
                tabIndex={code === active ? 0 : -1}
                className="alerts-tab"
                onClick={() => setChosen(code)}
              >
                {LANGUAGE_NAMES[code] ?? code}
              </button>
            ))}
          </div>
        )}
        {active && (
          <div
            role={langs.length > 1 ? "tabpanel" : undefined}
            id={`alerts-panel-${active}`}
            aria-labelledby={langs.length > 1 ? `alerts-tab-${active}` : undefined}
            className="alerts-channels"
          >
            {(byLang.get(active) ?? []).map((alert) => (
              <PublicAlert
                lang={lang}
                key={JSON.stringify([
                  comms.ledger_id,
                  alert.channel,
                  alert.lang,
                  alert.body,
                  alert.source_ledger_ids,
                ])}
                alert={alert}
                t={t}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
