import { type CounterfactualPlan } from "./api";

interface WhatIfViewProps {
  baseline: CounterfactualPlan;
  scenarios: CounterfactualPlan[];
  onLaunch: (intervention: string) => void;
  t: any;
}

export function WhatIfView({ baseline, scenarios, onLaunch, t }: WhatIfViewProps) {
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
              <span className="whatif-rank">{t.rank} {plan.rank}</span>
              <span className="whatif-score">{t.score}: {plan.score}</span>
            </div>

            <h3 className="whatif-name">
              {plan.intervention === "baseline" ? t.baseline : t.interventions[plan.intervention] || plan.intervention}
            </h3>

            <p className="whatif-description">{plan.description}</p>

            <dl className="whatif-metrics">
              <div className="whatif-metric">
                <dt>{t.vehiclesInRed}</dt>
                <dd>{plan.vehicles_entering_red}</dd>
              </div>
              <div className="whatif-metric">
                <dt>{t.populationInOrange}</dt>
                <dd>{plan.population_in_orange_low.toLocaleString()}–{plan.population_in_orange_high.toLocaleString()}</dd>
              </div>
              <div className="whatif-metric">
                <dt>{t.minutesToCare}</dt>
                <dd>{plan.minutes_to_definitive_care.toFixed(1)}</dd>
              </div>
              <div className="whatif-metric">
                <dt>{t.secondaryTransfers}</dt>
                <dd>{plan.secondary_transfers}</dd>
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