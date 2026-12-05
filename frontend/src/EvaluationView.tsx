import { type Strings, type Lang } from "./i18n";

interface EvaluationRow {
  test: string;
  target: string;
  details?: string;
}

/**
 * The targets come from the brief. No measured value is shown here: the numbers come from a
 * real run of backend/scripts/run_evaluation.py, which writes backend/evaluation_results.json.
 * Until a run is published with the app, every row reads "not measured".
 */
const EVALUATION_DATA: EvaluationRow[] = [
  {
    test: "Guardian Tests",
    target: "100% pass",
    details: "Three Guardian gates run on every incident; a failing gate blocks the run.",
  },
  {
    test: "Physics Model Validation",
    target: "100% pass",
    details: "Pool fire (Thomas), explosion (TNO multi-energy), fireball, jet fire, Gaussian dispersion, smoke (Briggs), checked by the backend test suite.",
  },
  {
    test: "Twin Coverage",
    target: "≥ 95% arterial roads",
    details: "OSMnx motorway/trunk/primary/secondary/tertiary; WorldPop H3 r9 population; hospitals from OSM.",
  },
  {
    test: "End-to-End Latency (avg)",
    target: "≤ 60 s",
    details: "Full agent pipeline with Guardian gates, from report to communications package.",
  },
  {
    test: "Classification Accuracy (incident class)",
    target: "≥ 95%",
    details: "Intake classification of the five reference incidents, compared with their recorded class.",
  },
  {
    test: "Unsupported Claims",
    target: "0",
    details: "Guardian source audit: every claim must cite a source in the ledger.",
  },
];

const NOT_MEASURED = { en: "Not measured", ar: "لم يُقَس بعد" };

export function EvaluationView({ t, lang }: { t: Strings; lang: Lang }) {
  const isRtl = lang === "ar";

  return (
    <div className="evaluation-view" dir={isRtl ? "rtl" : "ltr"}>
      <header className="evaluation-header">
        <h1>{t.evaluationTitle}</h1>
        <p className="evaluation-subtitle">{t.evaluationSubtitle}</p>
      </header>

      <section className="evaluation-table-section" aria-labelledby="eval-table-title">
        <h2 id="eval-table-title" className="visually-hidden">{t.evaluationTitle} {t.evaluationDetails}</h2>
        <div className="table-wrapper">
          <table className="evaluation-table">
            <thead>
              <tr>
                <th scope="col">{t.evaluationGuardianTests} / {t.evaluationPhysicsValidation} / {t.evaluationTwinCoverage} / {t.evaluationLatency} / {t.evaluationAccuracy} / {t.evaluationUnsupportedClaims}</th>
                <th scope="col">{t.evaluationTarget}</th>
                <th scope="col">{t.evaluationActual}</th>
                <th scope="col">{t.evaluationStatus}</th>
              </tr>
            </thead>
            <tbody>
              {EVALUATION_DATA.map((row, i) => (
                <tr key={i} className="eval-row">
                  <td className="eval-test">
                    <strong>{row.test}</strong>
                    {row.details && <span className="eval-details">{row.details}</span>}
                  </td>
                  <td className="eval-target">{row.target}</td>
                  <td className="eval-actual">{lang === "ar" ? NOT_MEASURED.ar : NOT_MEASURED.en}</td>
                  <td className="eval-status">
                    <span className="status-badge">—</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="evaluation-notes">
        <h3>{t.evaluationDetails}</h3>
        <ul>
          <li>Reference incidents: Aqaba 2022, Majiya 2024, Ramses 2019, Al-Tleil 2021, Al-Warraq 2026</li>
          <li>Three Guardian gates: gate1 record validation, gate2 hazard/exposure/medical, gate3 IAP feasibility</li>
          <li>Measured values come from backend/scripts/run_evaluation.py; none are shown until a run is published</li>
          <li>Physics models: pool fire (Thomas), explosion (TNO multi-energy), fireball, jet fire, Gaussian dispersion, smoke (Briggs)</li>
          <li>Twin data: OSMnx arterial roads, WorldPop H3 r9 population, hospitals from OSM</li>
          <li>Pipeline: 11 agents (intake, vision, context, gate1, hazard, exposure, medical, gate2, counterfactual, planner, gate3, communications)</li>
          <li>Languages: Arabic (default, RTL), English, French, German, Italian</li>
          <li>Guardian tests run as part of every pipeline execution; failures block the run.</li>
        </ul>
      </section>
    </div>
  );
}
