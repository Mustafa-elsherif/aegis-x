import type { Lang, Strings } from "./i18n";
import VERSION from "../../VERSION?raw";
import "./pages.css";

export function AboutView({ t }: { t: Strings; lang: Lang }) {
  const rows: [string, string][] = [
    [t.aboutVersion, VERSION.trim()],
    [t.aboutBuiltWith, t.aboutTechStack],
    [t.aboutPhysicsModels, t.aboutPhysicsList],
    [t.aboutTwinData, t.aboutTwinList],
    [t.aboutGuardian, t.aboutGuardianList],
    [t.aboutLanguages, t.aboutLanguagesList],
    [t.aboutReferenceIncidents, t.aboutRefList],
    [t.aboutLicense, t.aboutLicenseText],
    [t.aboutAttribution, t.aboutAttributionList],
    [t.aboutContact, t.aboutContactText],
  ];

  return (
    <article className="page">
      <header className="page-head">
        <h1>{t.aboutTitle}</h1>
        <p className="page-intro">{t.aboutSubtitle}</p>
      </header>
      <dl className="about-list">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
