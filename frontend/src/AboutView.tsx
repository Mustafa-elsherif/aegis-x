import { type Lang, type Strings, formatNumber } from "./i18n";
import { PROPOSAL } from "./proposalContent";
import VERSION from "../../VERSION?raw";
import { VisionModelCard } from "./VisionCard";
import "./pages.css";

function Pairs({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="about-list">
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

      <Pairs rows={rows} />

      <section className="about-section" aria-labelledby="about-loop">
        <h2 id="about-loop">{p.loopTitle}</h2>
        <ol className="about-loop">
          {p.loop.map((phase) => (
            <li key={phase}>{phase}</li>
          ))}
        </ol>
        <p className="about-note">{p.loopNote}</p>
        <Pairs rows={p.modes} />
      </section>

      <section className="about-section" aria-labelledby="about-classes">
        <h2 id="about-classes">{p.classesTitle}</h2>
        <div className="about-table-wrap">
          <table className="about-table">
            <thead>
              <tr>
                {p.classesHead.map((h) => (
                  <th key={h} scope="col">{h}</th>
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
        <Pairs rows={p.methods} />
      </section>

      <section className="about-section" aria-labelledby="about-data">
        <h2 id="about-data">{p.dataTitle}</h2>
        <Pairs rows={p.data} />
      </section>

      <section className="about-section" aria-labelledby="about-tech">
        <h2 id="about-tech">{p.techTitle}</h2>
        <Pairs rows={p.tech} />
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

      <section className="about-section" aria-labelledby="about-criteria">
        <h2 id="about-criteria">{p.criteriaTitle}</h2>
        <div className="about-table-wrap">
          <table className="about-table">
            <thead>
              <tr>
                {p.criteriaHead.map((h) => (
                  <th key={h} scope="col">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {p.criteria.map(([name, weight, where]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td className="num">{formatNumber(weight, lang)}%</td>
                  <td>{where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-awards">
        <h2 id="about-awards">{p.awardsTitle}</h2>
        <Pairs rows={p.awards} />
      </section>
    </article>
  );
}
