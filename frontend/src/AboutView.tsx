import { type Strings, type Lang } from "./i18n";

export function AboutView({ t, lang }: { t: Strings; lang: Lang }) {
  const isRtl = lang === "ar";

  return (
    <div className="about-view" dir={isRtl ? "rtl" : "ltr"}>
      <header className="about-header">
        <h1>{t.aboutTitle}</h1>
        <p className="about-subtitle">{t.aboutSubtitle}</p>
      </header>

      <main className="about-main">
        <section className="about-section" aria-labelledby="version-title">
          <h2 id="version-title">{t.aboutVersion}</h2>
          <p>1.0.0</p>
        </section>

        <section className="about-section" aria-labelledby="built-title">
          <h2 id="built-title">{t.aboutBuiltWith}</h2>
          <p>{t.aboutTechStack}</p>
        </section>

        <section className="about-section" aria-labelledby="physics-title">
          <h2 id="physics-title">{t.aboutPhysicsModels}</h2>
          <p>{t.aboutPhysicsList}</p>
        </section>

        <section className="about-section" aria-labelledby="twin-title">
          <h2 id="twin-title">{t.aboutTwinData}</h2>
          <p>{t.aboutTwinList}</p>
        </section>

        <section className="about-section" aria-labelledby="guardian-title">
          <h2 id="guardian-title">{t.aboutGuardian}</h2>
          <p>{t.aboutGuardianList}</p>
        </section>

        <section className="about-section" aria-labelledby="languages-title">
          <h2 id="languages-title">{t.aboutLanguages}</h2>
          <p>{t.aboutLanguagesList}</p>
        </section>

        <section className="about-section" aria-labelledby="references-title">
          <h2 id="references-title">{t.aboutReferenceIncidents}</h2>
          <p>{t.aboutRefList}</p>
        </section>

        <section className="about-section" aria-labelledby="license-title">
          <h2 id="license-title">{t.aboutLicense}</h2>
          <p>{t.aboutLicenseText}</p>
        </section>

        <section className="about-section" aria-labelledby="attribution-title">
          <h2 id="attribution-title">{t.aboutAttribution}</h2>
          <p>{t.aboutAttributionList}</p>
        </section>

        <section className="about-section about-contact" aria-labelledby="contact-title">
          <h2 id="contact-title">{t.aboutContact}</h2>
          <p>{t.aboutContactText}</p>
        </section>
      </main>
    </div>
  );
}