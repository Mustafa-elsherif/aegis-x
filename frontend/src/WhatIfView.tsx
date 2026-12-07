import { useState } from "react";
import { type CounterfactualPlan } from "./api";
import { formatNumber, type Lang, type Strings } from "./i18n";

interface WhatIfViewProps {
  baseline: CounterfactualPlan;
  scenarios: CounterfactualPlan[];
  onLaunch: (intervention: string) => void;
  status?: string | null;
  lang: Lang;
  t: Strings;
}

export function WhatIfView({ baseline, scenarios, onLaunch, status, lang, t }: WhatIfViewProps) {
  const allPlans = [baseline, ...scenarios];
  const [picked, setPicked] = useState<string | null>(null);
  const chosen = allPlans.find((plan) => plan.intervention === picked) ?? null;

  const name = (plan: CounterfactualPlan) =>
    plan.intervention === "baseline"
      ? t.baseline
      : (t.interventions as Record<string, string>)[plan.intervention] ?? plan.intervention;

  // How the chosen plan moves each number against the baseline.
  const delta = (now: number, was: number, digits = 0) => {
    const d = now - was;
    if (Math.abs(d) < (digits > 0 ? 0.05 : 0.5)) return t.whatIfNoChange;
    return `${d > 0 ? "+" : "\u2212"}${formatNumber(Math.abs(d), lang, digits)}`;
  };

  const run = (plan: CounterfactualPlan) => {
    setPicked(plan.intervention);
    onLaunch(plan.intervention);
  };

  return (
    <section className="whatif-view">
      <h2>{t.whatIfTitle}</h2>
      <p className="whatif-subtitle">{t.whatIfSubtitle}</p>

      <div className="whatif-grid">
        {allPlans.map((plan) => (
          <div
            key={plan.intervention}
            className={`whatif-card ${plan.rank === 1 ? "whatif-card--best" : ""} ${
              plan.intervention === picked ? "is-selected" : ""
            }`}
          >
            <div className="whatif-header">
              <span className="whatif-rank">{t.rank} {formatNumber(plan.rank, lang)}</span>
              <span className="whatif-score">{t.score}: {formatNumber(plan.score, lang, 1)}</span>
            </div>

            <h3 className="whatif-name">{name(plan)}</h3>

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
                aria-pressed={plan.intervention === picked}
                onClick={() => run(plan)}
              >
                {plan.rank === 1 ? t.selectThisPlan : t.launchWhatIf}
              </button>
            )}
          </div>
        ))}
      </div>

      {chosen && (
        <div className="whatif-result" role="status">
          <h3>
            {t.whatIfOutcome}: {name(chosen)}
          </h3>
          <p className="whatif-subtitle">{t.whatIfDelta}</p>
          <dl className="whatif-metrics">
            <div className="whatif-metric">
              <dt>{t.vehiclesInRed}</dt>
              <dd>
                {formatNumber(chosen.vehicles_entering_red, lang)}{" "}
                <span className="whatif-delta">
                  {delta(chosen.vehicles_entering_red, baseline.vehicles_entering_red)}
                </span>
              </dd>
            </div>
            <div className="whatif-metric">
              <dt>{t.populationInOrange}</dt>
              <dd>
                {formatNumber(chosen.population_in_orange_low, lang)}–{formatNumber(chosen.population_in_orange_high, lang)}{" "}
                <span className="whatif-delta">
                  {delta(chosen.population_in_orange_high, baseline.population_in_orange_high)}
                </span>
              </dd>
            </div>
            <div className="whatif-metric">
              <dt>{t.minutesToCare}</dt>
              <dd>
                {formatNumber(chosen.minutes_to_definitive_care, lang, 1)}{" "}
                <span className="whatif-delta">
                  {delta(chosen.minutes_to_definitive_care, baseline.minutes_to_definitive_care, 1)}
                </span>
              </dd>
            </div>
            <div className="whatif-metric">
              <dt>{t.secondaryTransfers}</dt>
              <dd>
                {formatNumber(chosen.secondary_transfers, lang)}{" "}
                <span className="whatif-delta">
                  {delta(chosen.secondary_transfers, baseline.secondary_transfers)}
                </span>
              </dd>
            </div>
          </dl>
          {status && <p className="whatif-status">{status}</p>}
        </div>
      )}
    </section>
  );
}
