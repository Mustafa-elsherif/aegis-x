import { type Strings, type Lang } from "./i18n";

interface LandingViewProps {
  t: Strings;
  lang: Lang;
  onStartReport: () => void;
  onReplay: () => void;
}

export function LandingView({ t, lang, onStartReport, onReplay }: LandingViewProps) {
  const isRtl = lang === "ar";

  return (
    <div className="landing-view" dir={isRtl ? "rtl" : "ltr"}>
      <header className="landing-header">
        <h1>{t.landingTitle}</h1>
        <p className="landing-subtitle">{t.landingSubtitle}</p>
      </header>

      <main className="landing-main">
        <section className="landing-actions">
          <button className="landing-btn landing-btn--primary" onClick={onStartReport}>
            {t.landingStart}
          </button>
          <button className="landing-btn landing-btn--secondary" onClick={onReplay}>
            {t.landingReplay}
          </button>
        </section>

        <section className="landing-reference" aria-labelledby="reference-title">
          <h2 id="reference-title">{t.landingReferenceIncidents}</h2>
          <ul className="reference-list">
            <li>
              <strong>Al-Warraq 2026</strong> — Fuel tanker fire, Greater Cairo
            </li>
            <li>
              <strong>Aqaba 2022</strong> — Chlorine release, Jordan port
            </li>
            <li>
              <strong>Majiya 2024</strong> — Fuel tanker explosion, Niger
            </li>
            <li>
              <strong>Ramses 2019</strong> — Station crash and fire, Cairo
            </li>
            <li>
              <strong>Al-Tleil 2021</strong> — Fuel tank explosion, Lebanon
            </li>
          </ul>
        </section>

        <section className="landing-features" aria-labelledby="features-title">
          <h2 id="features-title">{t.landingFeatures}</h2>
          <ul className="features-list">
            <li>{t.landingFeature1}</li>
            <li>{t.landingFeature2}</li>
            <li>{t.landingFeature3}</li>
            <li>{t.landingFeature4}</li>
            <li>{t.landingFeature5}</li>
            <li>{t.landingFeature6}</li>
          </ul>
        </section>
      </main>

      <footer className="landing-footer">
        <p>{t.landingFooter}</p>
      </footer>
    </div>
  );
}