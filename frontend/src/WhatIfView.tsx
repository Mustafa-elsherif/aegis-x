import { words } from "./words";
import { useState } from "react";
import { type CounterfactualPlan } from "./api";
import { formatNumber, type Lang, type Strings } from "./i18n";

interface WhatIfViewProps {
  baseline: CounterfactualPlan;
  scenarios: CounterfactualPlan[];
  stress: import("./api").Stress[];
  onLaunch: (intervention: string) => void;
  status?: string | null;
  history: import("./api").DecisionRecord[];
  saving: boolean;
  unavailable: boolean;
  retry: () => void;
  saved: string | null;
  lang: Lang;
  t: Strings;
}

export function WhatIfView({
  baseline,
  scenarios,
  stress,
  onLaunch,
  status,
  saved,
  history,
  saving,
  unavailable,
  retry,
  lang,
  t,
}: WhatIfViewProps) {
  const allPlans = [baseline, ...scenarios.filter((p) => p.intervention !== baseline.intervention)];
  const [picked, setPicked] = useState<string | null>(null);
  const current = picked ?? saved;
  const chosen = allPlans.find((plan) => plan.intervention === current) ?? null;

  const name = (plan: CounterfactualPlan) =>
    plan.intervention === "baseline"
      ? t.baseline
      : ((t.interventions as Record<string, string>)[plan.intervention] ?? plan.intervention);

  // How the chosen plan moves each number against the baseline.
  const delta = (now: number, was: number, digits = 0) => {
    const d = now - was;
    if (Math.abs(d) < (digits > 0 ? 0.05 : 0.5)) return t.whatIfNoChange;
    return `${d > 0 ? "+" : "\u2212"}${formatNumber(Math.abs(d), lang, digits)}`;
  };

  const run = (plan: CounterfactualPlan) => {
    setPicked(plan.intervention);
  };

  const w = words(lang);
  const planName = (id: string) =>
    id === "baseline" ? t.baseline : ((t.interventions as Record<string, string>)[id] ?? id);
  const reversal = stress?.find((row) => row.first.join() !== stress[0].first.join());
  const result = chosen && (
    <div className="whatif-result" role="status">
      <h3>
        {t.whatIfOutcome}: {name(chosen)}
      </h3>
      {status && saved === current && <p className="whatif-status">{status}</p>}
      <button
        className="whatif-launch"
        disabled={saved === current || saving || unavailable}
        onClick={() => onLaunch(chosen.intervention)}
      >
        {lang === "ar"
          ? "احفظ المراجعة فقط"
          : lang === "fr"
            ? "Enregistrer l’avis"
            : lang === "de"
              ? "Bewertung speichern"
              : lang === "it"
                ? "Salva revisione"
                : "Save review only"}
      </button>
      <button className="alert-copy" onClick={() => setPicked("baseline")}>
        {w("reset")}
      </button>
      <p className="whatif-subtitle">
        {t.whatIfDelta} · <bdi>{chosen.ledger_id}</bdi>
      </p>
      <dl className="whatif-metrics">
        <div className="whatif-metric">
          <dt>{t.vehiclesInRed}</dt>
          <dd dir="ltr">
            {formatNumber(chosen.vehicles_entering_red, lang)}{" "}
            <span className="whatif-delta" dir="auto">
              {delta(chosen.vehicles_entering_red, baseline.vehicles_entering_red)}
            </span>
          </dd>
        </div>
        <div className="whatif-metric">
          <dt>{t.populationInOrange}</dt>
          <dd dir="ltr">
            {formatNumber(chosen.population_in_orange_low, lang)}–
            {formatNumber(chosen.population_in_orange_high, lang)}{" "}
            <span className="whatif-delta" dir="auto">
              {delta(chosen.population_in_orange_high, baseline.population_in_orange_high)}
            </span>
          </dd>
        </div>
        <div className="whatif-metric">
          <dt>{t.minutesToCare}</dt>
          <dd dir="ltr">
            {formatNumber(chosen.minutes_to_definitive_care, lang, 1)}{" "}
            <span className="whatif-delta" dir="auto">
              {delta(chosen.minutes_to_definitive_care, baseline.minutes_to_definitive_care, 1)}
            </span>
          </dd>
        </div>
        <div className="whatif-metric">
          <dt>{t.secondaryTransfers}</dt>
          <dd dir="ltr">
            {formatNumber(chosen.secondary_transfers, lang)}{" "}
            <span className="whatif-delta" dir="auto">
              {delta(chosen.secondary_transfers, baseline.secondary_transfers)}
            </span>
          </dd>
        </div>
      </dl>
    </div>
  );

  return (
    <section className="whatif-view">
      <h2>{t.whatIfTitle}</h2>
      {status && saved !== current && (
        <p className="whatif-status">
          {status} {saved && planName(saved)}
        </p>
      )}
      <p className="whatif-subtitle">{t.whatIfSubtitle}</p>
      {unavailable && (
        <div role="alert">
          {w("unavailable")} <button onClick={retry}>{w("refresh")}</button>
        </div>
      )}
      {saving && <p role="status">{w("loadingNow")}</p>}
      {history.length > 0 && (
        <details className="decisions">
          <summary>
            {w("timeline")} · R{history[0].revision}
          </summary>
          <p>{w("readOnly")}</p>
          <ol>
            {history.map((row) => (
              <li key={row.ledger_id}>
                <button onClick={() => setPicked(row.note.slice(5))}>
                  <span>
                    <bdi>R{row.revision}</bdi> · {w(row.decision === "edit" ? "correction" : row.decision)} ·{" "}
                    {planName(row.note.slice(5))}
                  </span>
                  <time dateTime={row.timestamp}>{new Date(row.timestamp).toLocaleString(lang)}</time>
                </button>
              </li>
            ))}
          </ol>
        </details>
      )}

      {!!stress?.length && (
        <details className="ax-stress">
          <summary>
            {w("sensitivity")} · {reversal ? w("rankingUncertain") : w("sameRank")}
          </summary>
          <p>{w("stressExplanation")}</p>
          {stress.map((row) => (
            <div className="ax-stress-row" key={row.removed}>
              <span>{row.removed === "baseline" ? t.baseline : "− " + planName(row.removed)}</span>
              <strong>{row.first.map(planName).join(" = ")}</strong>
              <bdi>
                {t.score} · {row.scores[row.first[0]]}
              </bdi>
            </div>
          ))}
          {reversal && (
            <p>
              {w("reviewing")} · {planName(reversal.removed)}
            </p>
          )}
        </details>
      )}
      <div className="whatif-grid">
        <div className="whatif-columns" aria-hidden="true">
          <span>{t.rank}</span>
          <span>{t.score}</span>
          <span>{t.vehiclesInRed}</span>
          <span>{t.populationInOrange}</span>
          <span>{t.minutesToCare}</span>
          <span>{t.secondaryTransfers}</span>
        </div>
        {allPlans.map((plan, index) => (
          <div
            key={index === 0 ? "reference" : plan.intervention}
            className={`whatif-card ${plan.rank === 1 ? "whatif-card--best" : ""} ${
              plan.intervention === current ? "is-selected" : ""
            }`}
          >
            <div className="whatif-header">
              <span className="whatif-rank">
                {index === 0 && `${t.whatIfReference} · `}
                {t.rank} {formatNumber(plan.rank, lang)}
              </span>
              <h3 className="whatif-name">{name(plan)}</h3>
            </div>
            <span className="whatif-score">
              <span>{t.score} </span>
              <bdi>{formatNumber(plan.score, lang, 1)}</bdi>
            </span>

            <dl className="whatif-metrics">
              <div className="whatif-metric">
                <dt>{t.vehiclesInRed}</dt>
                <dd dir="ltr">{formatNumber(plan.vehicles_entering_red, lang)}</dd>
              </div>
              <div className="whatif-metric">
                <dt>{t.populationInOrange}</dt>
                <dd dir="ltr">
                  {formatNumber(plan.population_in_orange_low, lang)}–
                  {formatNumber(plan.population_in_orange_high, lang)}
                </dd>
              </div>
              <div className="whatif-metric">
                <dt>{t.minutesToCare}</dt>
                <dd dir="ltr">{formatNumber(plan.minutes_to_definitive_care, lang, 1)}</dd>
              </div>
              <div className="whatif-metric">
                <dt>{t.secondaryTransfers}</dt>
                <dd dir="ltr">{formatNumber(plan.secondary_transfers, lang)}</dd>
              </div>
            </dl>

            {plan.intervention !== "baseline" && (
              <button
                className={`whatif-launch ${plan.rank === 1 ? "whatif-launch--primary" : ""}`}
                aria-pressed={plan.intervention === current}
                onClick={() => run(plan)}
              >
                {plan.rank === 1 ? t.selectThisPlan : t.launchWhatIf}
              </button>
            )}
            {plan.intervention === current && result}
          </div>
        ))}
      </div>
    </section>
  );
}
