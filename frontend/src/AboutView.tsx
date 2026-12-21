import type { Lang, Strings } from "./i18n";
import { words } from "./words";
import { PROPOSAL } from "./proposalContent";
import { VisionModelCard } from "./VisionCard";
import "./pages.css";

function Pairs({ rows, compact = false }: { rows: [string, string][]; compact?: boolean }) {
  return (
    <dl className={compact ? "about-list is-compact" : "about-list"}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function AboutView({ t, lang }: { t: Strings; lang: Lang }) {
  const p = PROPOSAL[lang];
  // Methods, data and technology have their own sections; this keeps only the release facts.
  const facts: [string, string][] = [
    [t.aboutVersion, __APP_VERSION__],
    [t.aboutLanguages, t.aboutLanguagesList],
    [t.aboutReferenceIncidents, t.aboutRefList],
    [t.aboutLicense, t.aboutLicenseText],
    [t.aboutAttribution, t.aboutAttributionList],
  ];

  return (
    <article className="page">
      <header className="page-head">
        <h1>{t.aboutTitle}</h1>
        <p className="page-intro">{t.aboutSubtitle}</p>
      </header>

      <section className="about-section" aria-labelledby="about-product">
        <h2 id="about-product">{p.productTitle}</h2>
        {p.product.map((para) => (
          <p key={para} className="about-note">
            {para}
          </p>
        ))}
      </section>

      <section className="about-section" aria-labelledby="about-loop">
        <h2 id="about-loop">{p.loopTitle}</h2>
        <ol className="about-loop">
          {p.loop.map((phase) => (
            <li key={phase}>{phase}</li>
          ))}
        </ol>
        <p className="about-note">{p.loopNote}</p>
        <nav className="about-routes" aria-label={words(lang)("routes")}>
          {p.modes.map(([label, description], i) => (
            <a key={label} href={["#/console", "#/demo", "#/analysis"][i]}>
              <strong>{label} ↗</strong>
              <span>{description}</span>
            </a>
          ))}
        </nav>
      </section>

      <section className="about-section" aria-labelledby="about-classes">
        <h2 id="about-classes">{p.classesTitle}</h2>
        <div className="about-table-wrap" role="region" aria-labelledby="about-classes" tabIndex={0}>
          <table className="about-table">
            <thead>
              <tr>
                {p.classesHead.map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {p.classes.map(([name, model, limits]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{model}</td>
                  <td>{limits}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-harm">
        <h2 id="about-harm">{p.harmTitle}</h2>
        <p className="about-note">{p.harmIntro}</p>
        <ol className="about-harm">
          {p.harm.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ol>
        <p className="about-strong">{p.noDeaths}</p>
      </section>

      <section className="about-section" aria-labelledby="about-methods">
        <h2 id="about-methods">{p.methodsTitle}</h2>
        <Pairs rows={p.methods} compact />
      </section>

      <section className="about-section" aria-labelledby="about-data">
        <h2 id="about-data">{p.dataTitle}</h2>
        <Pairs rows={p.data} compact />
      </section>

      <section className="about-section" aria-labelledby="about-tech">
        <h2 id="about-tech">{p.techTitle}</h2>
        <Pairs rows={p.tech} compact />
      </section>

      <VisionModelCard lang={lang} />

      <section className="about-section" aria-labelledby="about-safety">
        <h2 id="about-safety">{p.safetyTitle}</h2>
        <ul className="about-bullets">
          {p.safety.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section className="about-section" aria-labelledby="about-release">
        <h2 id="about-release">
          {p.releaseTitle} <bdi>{__APP_VERSION__}</bdi>
        </h2>
        <ul className="about-bullets">
          {p.release.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <Pairs rows={facts} />
      </section>
    </article>
  );
}
