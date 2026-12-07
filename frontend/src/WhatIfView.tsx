import { type CounterfactualPlan } from "./api";
import { formatNumber, type Lang, type Strings } from "./i18n";

interface WhatIfViewProps {
  baseline: CounterfactualPlan;
  scenarios: CounterfactualPlan[];
  onLaunch: (intervention: string) => void;
  lang: Lang;
  t: Strings;
}

export function WhatIfView({ baseline, scenarios, onLaunch, lang, t }: WhatIfViewProps) {
  const allPlans = [baseline, ...scenarios];

  return (
    <section className="whatif-view">
      <h2>{t.whatIfTitle}</h2>
      <p className="whatif-subtitle">{t.whatIfSubtitle}</p>

      <div className="whatif-grid">
        {allPlans.map((plan) => (
          <div
            key={plan.intervention}
            className={`whatif-card ${plan.rank === 1 ? "whatif-card--best" : ""}`}
          >
            <div className="whatif-header">
              <span className="whatif-rank">{t.rank} {formatNumber(plan.rank, lang)}</span>
              <span className="whatif-score">{t.score}: {formatNumber(plan.score, lang, 1)}</span>
            </div>

            <h3 className="whatif-name">
              {plan.intervention === "baseline" ? t.baseline : (t.interventions as Record<string, string>)[plan.intervention] ?? plan.intervention}
            </h3>

            <p className="whatif-description">{plan.description}</p>

            <dl className="whatif-metrics">
              <div className="whatif-metric">
                <dt>{t.vehiclesInRed}</dt>
                <dd>{formatNumber(plan.vehicles_entering_red, lang)}</dd>
              </div>
              <div className="whatif-metric">
                <dt>{t.populationInOrange}</dt>
                <dd>{formatNumber(plan.population_in_orange_low, lang)}–{formatNumber(plan.population_in_orange_high, lang)}</dd>
              </div>
              <div className="whatif-metric">
                <dt>{t.minutesToCare}</dt>
                <dd>{formatNumber(plan.minutes_to_definitive_care, lang, 1)}</dd>
              </div>
              <div className="whatif-metric">
                <dt>{t.secondaryTransfers}</dt>
                <dd>{formatNumber(plan.secondary_transfers, lang)}</dd>
              </div>
            </dl>

            {plan.intervention !== "baseline" && (
              <button
                className={`whatif-launch ${plan.rank === 1 ? "whatif-launch--primary" : ""}`}
                onClick={() => onLaunch(plan.intervention)}
              >
                {plan.rank === 1 ? t.selectThisPlan : t.launchWhatIf}
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}