import { type Strings, type Lang } from "./i18n";

interface EvaluationRow {
  test: string;
  target: string;
  details?: string;
  actual: { en: string; ar: string };
  status: "pass" | "fail" | "none";
}

/**
 * The targets come from the brief. The measured column is copied from a real run of
 * backend/scripts/run_evaluation.py (backend/evaluation_results.json, 2026-12-05) and from the
 * backend test suite. A row the harness does not measure says so instead of showing an estimate.
 */
const EVALUATION_DATA: EvaluationRow[] = [
  {
    test: "Guardian Tests",
    target: "100% pass",
    details: "Three Guardian gates run on every incident; a failing gate blocks the run.",
    actual: { en: "15 / 15 gates passed (5 incidents × 3)", ar: "15 / 15 بوابة ناجحة (5 حوادث × 3)" },
    status: "pass",
  },
  {
    test: "Physics Model Validation",
    target: "100% pass",
    details: "Pool fire (Thomas), explosion (TNO multi-energy), fireball, jet fire, Gaussian dispersion, smoke (Briggs), checked by the backend test suite.",
    actual: { en: "57 / 57 physics and validation tests pass", ar: "57 / 57 اختبارًا فيزيائيًا وتحققيًا ناجحًا" },
    status: "pass",
  },
  {
    test: "Twin Coverage",
    target: "≥ 95% arterial roads",
    details: "OSMnx motorway/trunk/primary/secondary/tertiary; WorldPop H3 r9 population; hospitals from OSM.",
    actual: { en: "Not measured by the harness", ar: "لا تقيسه أداة التقييم" },
    status: "none",
  },
  {
    test: "End-to-End Latency (avg)",
    target: "≤ 60 s",
    details: "Full agent pipeline with Guardian gates, from report to communications package.",
    actual: { en: "3.6 s avg (max 4.8 s)", ar: "متوسط 3.6 ث (الأقصى 4.8 ث)" },
    status: "pass",
  },
  {
    test: "Classification Accuracy (incident class)",
    target: "≥ 95%",
    details: "Intake classification of the five reference incidents, compared with their recorded class.",
    actual: { en: "2 / 5 correct (40%)", ar: "2 / 5 صحيحة (40 %)" },
    status: "fail",
  },
  {
    test: "Unsupported Claims",
    target: "0",
    details: "Guardian source audit: every claim must cite a source in the ledger.",
    actual: { en: "1 item left unresolved in 5 runs", ar: "بند واحد غير محسوم في 5 تشغيلات" },
    status: "fail",
  },
];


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
                  <td className="eval-actual">{lang === "ar" ? row.actual.ar : row.actual.en}</td>
                  <td className="eval-status">
                    <span className={`status-badge status-${row.status}`}>
                      {row.status === "pass" ? "✓" : row.status === "fail" ? "✗" : "—"}
                    </span>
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
          <li>Measured values come from backend/scripts/run_evaluation.py (run 2026-12-05). Latency is with the recorded LLM response cache shipped in the repo; the first uncached run averaged 11.6 s (max 36 s)</li>
          <li>Classification: Majiya was read as an explosion, Al-Tleil as a liquid fire, and Ramses was left unclassified because its report is ambiguous. Intake leaves the class empty rather than guess</li>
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
