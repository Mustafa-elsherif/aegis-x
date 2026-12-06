import { useRef, useState, type KeyboardEvent } from "react";
import { type AlertMessage, type CommunicationsPackage } from "./api";
import { type Lang, type Strings } from "./i18n";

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

// GSM 03.38: the basic set costs one septet, the extension set two (escape + char).
const GSM_BASIC = new Set(
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà",
);
const GSM_EXTENDED = new Set("^{}\\[~]|€\f");

interface SmsSize {
  encoding: "GSM-7" | "UCS-2";
  units: number;
  parts: number;
}

/** How a handset carrier would send this text: encoding, units counted, and parts. */
export function smsSize(text: string): SmsSize {
  let septets = 0;
  for (const ch of text) {
    if (GSM_BASIC.has(ch)) septets += 1;
    else if (GSM_EXTENDED.has(ch)) septets += 2;
    else {
      // One character outside GSM-7 sends the whole message as UCS-2, counted in UTF-16 units.
      const units = text.length;
      return { encoding: "UCS-2", units, parts: units <= 70 ? 1 : Math.ceil(units / 67) };
    }
  }
  return { encoding: "GSM-7", units: septets, parts: septets <= 160 ? 1 : Math.ceil(septets / 153) };
}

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

function PublicAlert({ alert, t }: { alert: AlertMessage; t: Strings }) {
  const sms = alert.channel === "sms" ? smsSize(alert.body) : null;
  return (
    <article className="alert-card">
      <header className="alert-card-head">
        <span className="console-chip alert-channel">{alert.channel.toUpperCase()}</span>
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
        <CopyButton text={alert.body} t={t} />
      </header>
      <p className="alert-text" dir="auto">
        {alert.body}
      </p>
    </article>
  );
}

export function AlertsPanel({ comms, lang, t }: AlertsPanelProps) {
  const byLang = new Map<string, AlertMessage[]>();
  for (const alert of comms.public_alerts) {
    byLang.set(alert.lang, [...(byLang.get(alert.lang) ?? []), alert]);
  }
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

      <h3>{t.commanderBrief}</h3>
      <div className="alerts-briefs">
        {comms.commander_brief.map((brief) => (
          <details key={brief.lang} className="alert-card" open={brief.lang === lang}>
            <summary>
              <span className="console-chip">{LANGUAGE_NAMES[brief.lang] ?? brief.lang}</span>
              <span className="alert-subject" dir="auto">
                {brief.subject}
              </span>
            </summary>
            <div className="alert-card-tools">
              <CopyButton text={`${brief.subject}\n\n${brief.body}`} t={t} />
            </div>
            <pre className="alert-text" dir="auto">
              {brief.body}
            </pre>
          </details>
        ))}
      </div>

      <h3>{t.publicAlerts}</h3>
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
      {active && (
        <div
          role="tabpanel"
          id={`alerts-panel-${active}`}
          aria-labelledby={`alerts-tab-${active}`}
          className="alerts-channels"
        >
          {(byLang.get(active) ?? []).map((alert) => (
            <PublicAlert key={alert.channel} alert={alert} t={t} />
          ))}
        </div>
      )}
    </section>
  );
}
