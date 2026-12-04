import { type CommunicationsPackage, type AlertMessage } from "./api";
import { type Strings } from "./i18n";

interface AlertsPanelProps {
  comms: CommunicationsPackage | undefined;
  t: Strings;
}

export function AlertsPanel({ comms, t }: AlertsPanelProps) {
  if (!comms) return null;

  const commanderBriefs = comms.commander_brief;
  const publicAlerts = comms.public_alerts;

  // Group public alerts by language
  const alertsByLang = new Map<string, AlertMessage[]>();
  for (const alert of publicAlerts) {
    const existing = alertsByLang.get(alert.lang) || [];
    existing.push(alert);
    alertsByLang.set(alert.lang, existing);
  }

  return (
    <section className="alerts-panel">
      <h2>{t.alertsTitle}</h2>

      {/* Commander Briefs */}
      <div className="alerts-section">
        <h3>{t.commanderBrief}</h3>
        <div className="alerts-grid">
          {commanderBriefs.map((brief, i) => (
            <details key={i} className="alert-card brief-card">
              <summary>
                <span className="alert-lang">{brief.lang.toUpperCase()}</span>
                <span className="alert-subject">{brief.subject}</span>
              </summary>
              <div className="alert-body">
                <pre>{brief.body}</pre>
              </div>
            </details>
          ))}
        </div>
      </div>

      {/* Public Alerts */}
      <div className="alerts-section">
        <h3>{t.publicAlerts}</h3>
        <div className="alerts-tabs">
          {Array.from(alertsByLang.keys()).map((langCode, i) => (
            <button
              key={langCode}
              className={`alert-tab ${i === 0 ? "active" : ""}`}
              onClick={() => {
                document.querySelectorAll(".alert-tab").forEach((t) => t.classList.remove("active"));
                document.querySelectorAll(".alert-lang-panel").forEach((p) => p.classList.remove("active"));
                document.querySelector(`[data-alert-lang="${langCode}"]`)?.classList.add("active");
              }}
            >
              {langCode.toUpperCase()}
            </button>
          ))}
        </div>

        {Array.from(alertsByLang.entries()).map(([langCode, alerts], i) => (
          <div key={langCode} className={`alert-lang-panel ${i === 0 ? "active" : ""}`} data-alert-lang={langCode}>
            <div className="alert-channels">
              {alerts.map((alert, j) => (
                <details key={j} className="alert-card public-card">
                  <summary>
                    <span className="alert-channel">{alert.channel.toUpperCase()}</span>
                    <span className="alert-char-count">
                      {alert.body.length} {t.characters}
                    </span>
                  </summary>
                  <div className="alert-body">
                    <p>{alert.body}</p>
                    {alert.channel === "sms" && (
                      <div className="sms-info">
                        <span>
                          {alert.body.length <= 160 ? "✓ GSM-7 (160 chars)" : "⚠ UCS-2 (70 chars)"}
                        </span>
                      </div>
                    )}
                  </div>
                </details>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}