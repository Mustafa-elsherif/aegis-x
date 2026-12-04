import { type FormEvent, useEffect, useMemo, useState } from "react";
import {
  type Fact,
  type Health,
  type IncidentRecord,
  type LatLon,
  type NodeName,
  type NodeStatus,
  type ReferenceIncident,
  type CounterfactualPlan,
  getHealth,
  getReferenceIncident,
  getReferenceIncidents,
  getWhatIfScenarios,
  startIncident,
  useRun,
} from "./api";
import { formatNumber, type Lang, STRINGS, type Strings } from "./i18n";
import { MapView } from "./MapView";
import { WhatIfView } from "./WhatIfView";
import { IapButton } from "./IapButton";
import { AssistantChat } from "./AssistantChat";
import { AgentTraceView } from "./AgentTraceView";
import { AlertsPanel } from "./AlertsPanel";
import { ReplayView } from "./ReplayView";
import { LandingView } from "./LandingView";
import { EvaluationView } from "./EvaluationView";
import { AboutView } from "./AboutView";

const SENSE: NodeName[] = ["intake", "vision", "context"];
const ASSESS: NodeName[] = ["hazard", "exposure", "medical"];
const PLAN: NodeName[] = ["counterfactual", "planner", "gate3", "communications"];
const FIELDS: (keyof IncidentRecord)[] = [
  "incident_class",
  "substance",
  "un_number",
  "place",
  "quantity_m3",
  "quantity_kg",
  "casualties_reported",
  "vehicles_involved",
  "time_reported",
];

interface Timeline {
  time: string;
  fact: Record<string, string>;
}

function cairoIso(date: string, time: string): string {
  const probe = new Date(`${date}T${time}:00Z`);
  const offset =
    new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", timeZoneName: "longOffset" })
      .formatToParts(probe)
      .find((p) => p.type === "timeZoneName")
      ?.value.replace("GMT", "") || "+00:00";
  return new Date(`${date}T${time}:00${offset}`).toISOString();
}

function show(value: unknown, field: keyof IncidentRecord, t: Strings, lang: Lang): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return formatNumber(value, lang, 1);
  if (typeof value === "object") {
    const p = value as LatLon;
    return `${formatNumber(p.lat, lang, 4)}، ${formatNumber(p.lon, lang, 4)}`;
  }
  const text = String(value);
  if (field === "incident_class") return t.classes[text] ?? text;
  if (field === "substance") return t.substances[text] ?? text;
  return text;
}

function FactRow({
  name,
  fact,
  t,
  lang,
}: {
  name: keyof IncidentRecord;
  fact: Fact<unknown>;
  t: Strings;
  lang: Lang;
}) {
  const value = fact.status === "conflicting" ? fact.planning_value : fact.value;
  return (
    <div className={`fact fact-${fact.status}`}>
      <dt>{t.fields[name]}</dt>
      <dd>
        <span className="fact-value">
          {fact.status === "unknown" ? "" : show(value, name, t, lang)}
        </span>
        <span className="badge">{t.status[fact.status]}</span>
        {fact.status === "conflicting" && (
          <span className="fact-note">
            {t.askCommander}:{" "}
            {fact.candidates.map((c) => show(c.value, name, t, lang)).join(" / ")}
          </span>
        )}
      </dd>
    </div>
  );
}

function Step({ name, status, t }: { name: NodeName; status?: NodeStatus; t: Strings }) {
  const gate = name.startsWith("gate");
  return (
    <li className={`step ${gate ? "step-gate" : ""} step-${status ?? "waiting"}`}>
      {t.steps[name]}
    </li>
  );
}

export default function App() {
  const [lang, setLang] = useState<Lang>("ar");
  const t = STRINGS[lang];
  const LANGS: Lang[] = ["ar", "en", "fr", "de", "it"];
  const nextLang = () => setLang((l) => LANGS[(LANGS.indexOf(l) + 1) % LANGS.length]);
  const [health, setHealth] = useState<Health | null>(null);
  const [healthError, setHealthError] = useState(false);
  const [references, setReferences] = useState<ReferenceIncident[]>([]);
  const [replayId, setReplayId] = useState("");
  const [referenceTime, setReferenceTime] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [pin, setPin] = useState<LatLon | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [whatIfBaseline, setWhatIfBaseline] = useState<CounterfactualPlan | null>(null);
  const [whatIfScenarios, setWhatIfScenarios] = useState<CounterfactualPlan[]>([]);
  const [showReplay, setShowReplay] = useState(false);
  const [replayIncidentId, setReplayIncidentId] = useState<string>("");
  const [view, setView] = useState<"operations" | "evaluation" | "about">(() => {
    const params = new URLSearchParams(window.location.search);
    const v = params.get("view");
    if (v === "evaluation" || v === "about") return v;
    return "operations";
  });
  const { state, nodes, phase } = useRun(runId);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  useEffect(() => {
    let stop = false;
    const poll = () =>
      getHealth()
        .then((h) => {
          if (stop) return;
          setHealth(h);
          setHealthError(false);
          if (h.twin.status === "loading") setTimeout(poll, 3000);
        })
        .catch(() => !stop && setHealthError(true));
    poll();
    getReferenceIncidents()
      .then(setReferences)
      .catch(() => setReferences([]));
    return () => {
      stop = true;
    };
  }, []);

  const chooseReplay = async (id: string) => {
    setReplayId(id);
    setReferenceTime(null);
    if (!id) return;
    const ref = references.find((r) => r.id === id);
    const full = await getReferenceIncident(id);
    const first = (full.timeline as Timeline[])[0];
    setText(first.fact[lang as keyof typeof first.fact] || first.fact.en);
    if (ref) {
      setPin({ lat: ref.location.lat, lon: ref.location.lon });
      setReferenceTime(cairoIso(ref.date, first.time));
    }
  };

  const openReplayView = (id: string) => {
    setReplayIncidentId(id);
    setShowReplay(true);
  };

  const handleReplayAtTime = (_time: string, factText: string, referenceTime: string) => {
    setShowReplay(false);
    setReferenceTime(referenceTime);
    setText(factText);
  };

  const closeReplayView = () => {
    setShowReplay(false);
    setReplayIncidentId("");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const id = await startIncident({
        reports: [{ text, lang, lat: pin?.lat ?? null, lon: pin?.lon ?? null }],
        mode: replayId && referenceTime ? "replay" : "live",
        reference_time: replayId && referenceTime ? referenceTime : undefined,
      });
      setRunId(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  const zones = state.hazard?.zones ?? [];
  const hospitals = state.medical?.assignments ?? [];
  const pinShown = state.record?.location.value ?? state.record?.location.planning_value ?? pin;
  const busy = submitting || phase === "running";
  const ready = health?.twin.status === "ready";

  // Load what-if scenarios when run completes
  useEffect(() => {
    if (runId && (phase === "done" || phase === "blocked") && !whatIfBaseline) {
      const loadWhatIf = async () => {
        try {
          const data = await getWhatIfScenarios(runId);
          setWhatIfBaseline(data.baseline);
          setWhatIfScenarios(data.scenarios);
        } catch (err) {
          console.error("Failed to load what-if scenarios:", err);
        }
      };
      loadWhatIf();
    }
  }, [runId, phase, whatIfBaseline]);

  const statusLine = useMemo(() => {
    if (healthError) return t.serverDown;
    if (!health) return t.checking;
    if (health.twin.status !== "ready") return t.twinLoading;
    return health.models.configured ? t.modelsLive : t.modelsCached;
  }, [health, healthError, t]);

  // Show landing view when no run is active
  if (!runId && view === "operations") {
    return (
      <div className="shell landing-shell">
        <aside className="panel">
          <header className="masthead">
            <div>
              <h1>{t.appName}</h1>
              <p className="tagline">{t.tagline}</p>
            </div>
            <button
              type="button"
              className="quiet"
              onClick={nextLang}
              lang={LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length]}
            >
              {t.language}
            </button>
          </header>
          <p className={`server ${healthError ? "server-down" : ""}`} role="status">
            {statusLine}
          </p>
          <LandingView
            t={t}
            lang={lang}
            onStartReport={() => setView("operations")}
            onReplay={() => setView("operations")}
          />
        </aside>
        <main className="stage">
          <MapView
            pin={null}
            zones={[]}
            hospitals={[]}
            onPick={() => {}}
            label={t.pinHint}
          />
        </main>
      </div>
    );
  }

  // Show evaluation view
  if (view === "evaluation") {
    return (
      <div className="shell landing-shell">
        <aside className="panel">
          <header className="masthead">
            <div>
              <h1>{t.appName}</h1>
              <p className="tagline">{t.tagline}</p>
            </div>
            <div className="masthead-actions">
              <button
                type="button"
                className="quiet"
                onClick={nextLang}
                lang={LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length]}
              >
                {t.language}
              </button>
              <button
                type="button"
                className="quiet"
                onClick={() => setView("operations")}
              >
                ← {t.newReport}
              </button>
            </div>
          </header>
          <p className={`server ${healthError ? "server-down" : ""}`} role="status">
            {statusLine}
          </p>
          <EvaluationView t={t} lang={lang} />
        </aside>
        <main className="stage">
          <MapView
            pin={null}
            zones={[]}
            hospitals={[]}
            onPick={() => {}}
            label={t.pinHint}
          />
        </main>
      </div>
    );
  }

  // Show about view
  if (view === "about") {
    return (
      <div className="shell landing-shell">
        <aside className="panel">
          <header className="masthead">
            <div>
              <h1>{t.appName}</h1>
              <p className="tagline">{t.tagline}</p>
            </div>
            <div className="masthead-actions">
              <button
                type="button"
                className="quiet"
                onClick={nextLang}
                lang={LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length]}
              >
                {t.language}
              </button>
              <button
                type="button"
                className="quiet"
                onClick={() => setView("operations")}
              >
                ← {t.newReport}
              </button>
            </div>
          </header>
          <p className={`server ${healthError ? "server-down" : ""}`} role="status">
            {statusLine}
          </p>
          <AboutView t={t} lang={lang} />
        </aside>
        <main className="stage">
          <MapView
            pin={null}
            zones={[]}
            hospitals={[]}
            onPick={() => {}}
            label={t.pinHint}
          />
        </main>
      </div>
    );
  }

  const minutes = (s: number) => formatNumber(Math.round(s / 60), lang);

  const handleWhatIfLaunch = (intervention: string) => {
    // This will trigger a new what-if analysis with the selected intervention
    window.dispatchEvent(new CustomEvent("what-if-launch", { detail: { runId, intervention } }));
  };

  return (
    <div className="shell">
      <aside className="panel">
        <header className="masthead">
          <div>
            <h1>{t.appName}</h1>
            <p className="tagline">{t.tagline}</p>
          </div>
          <div className="masthead-actions">
            <button
              type="button"
              className="quiet"
              onClick={() => setView("evaluation")}
            >
              {t.evaluationTitle}
            </button>
            <button
              type="button"
              className="quiet"
              onClick={() => setView("about")}
            >
              {t.aboutTitle}
            </button>
            <button
              type="button"
              className="quiet"
              onClick={nextLang}
              lang={LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length]}
            >
              {t.language}
            </button>
          </div>
        </header>
        <p className={`server ${healthError ? "server-down" : ""}`} role="status">
          {statusLine}
        </p>

        <form className="report" onSubmit={submit}>
          <h2>{t.newReport}</h2>
          <label className="field">
            <span>{t.replay}</span>
            <div className="replay-select-row">
              <select value={replayId} onChange={(e) => void chooseReplay(e.target.value)}>
                <option value="">{t.replayNone}</option>
                {references.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title[lang as keyof typeof r.title] || r.title.en} ({r.date})
                  </option>
                ))}
              </select>
              {replayId && (
                <button
                  type="button"
                  className="replay-btn replay-btn--secondary"
                  onClick={() => openReplayView(replayId)}
                >
                  {t.openReplay}
                </button>
              )}
            </div>
          </label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.reportPlaceholder}
            rows={4}
            maxLength={4000}
            required
            aria-label={t.newReport}
          />
          <p className={`pin ${pin ? "pin-set" : ""}`}>{pin ? t.pinSet : t.pinHint}</p>
          <button type="submit" disabled={busy || !ready || !text.trim()}>
            {submitting ? t.starting : t.start}
          </button>
          {error && <p className="error">{error}</p>}
        </form>

        {runId && (
          <section aria-live="polite">
            <ol className="pipeline">
              {SENSE.map((n) => (
                <Step key={n} name={n} status={nodes[n]} t={t} />
              ))}
              <Step name="gate1" status={nodes.gate1} t={t} />
              {ASSESS.map((n) => (
                <Step key={n} name={n} status={nodes[n]} t={t} />
              ))}
              <Step name="gate2" status={nodes.gate2} t={t} />
              {PLAN.map((n) => (
                <Step key={n} name={n} status={nodes[n]} t={t} />
              ))}
            </ol>
            {phase === "blocked" && <p className="error">{t.blocked}</p>}
            {phase === "failed" && <p className="error">{t.failed}</p>}
          </section>
        )}

        {state.record && (
          <section>
            <h2>{t.record}</h2>
            <dl className="facts">
              {FIELDS.map((f) => (
                <FactRow
                  key={f}
                  name={f}
                  fact={state.record![f] as Fact<unknown>}
                  t={t}
                  lang={lang}
                />
              ))}
            </dl>
          </section>
        )}

        {state.conditions && (
          <section>
            <h2>{t.weather}</h2>
            <p className="row numbers">
              <span>{formatNumber(state.conditions.temperature_c, lang, 1)}°C</span>
              <span>
                {t.wind} {formatNumber(state.conditions.wind_speed_m_s, lang, 1)} m/s
              </span>
              <span>
                {t.stability} {state.conditions.stability}
              </span>
            </p>
          </section>
        )}

        {state.exposure && (
          <section>
            <h2>{t.zones}</h2>
            <ul className="zones">
              {state.exposure.zones.map((z, i) => {
                const zone = zones[i];
                return (
                  <li key={`${z.model}-${z.level}`} className={`zone zone-${z.kind}-${z.level}`}>
                    <span className="zone-name">
                      {z.kind === "cordon" ? t.cordon : t.advisory}
                      {zone?.distance_m != null &&
                        ` ${formatNumber(zone.distance_m, lang)} m`}
                    </span>
                    <span className="numbers">
                      {formatNumber(z.population_low, lang)}–
                      {formatNumber(z.population_high, lang)} {t.people}
                    </span>
                    {z.closed_roads.length > 0 && (
                      <span className="zone-roads">
                        {t.closedRoads}: {z.closed_roads.join("، ")}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {state.medical && (
          <section>
            <h2>{t.hospitals}</h2>
            {state.medical.casualties_planned === 0 && <p className="muted">{t.noCasualties}</p>}
            <ul className="hospitals">
              {hospitals.map((h) => (
                <li key={h.hospital_id}>
                  <span className="hospital-name">{h.name}</span>
                  <span className="row numbers">
                    <span>
                      {formatNumber(h.patients, lang)} {t.patients}
                    </span>
                    <span>
                      {minutes(h.travel_time_s)} {t.minutes}
                    </span>
                    {h.burn_capable && <span>{t.burnUnit}</span>}
                  </span>
                </li>
              ))}
            </ul>
            {state.medical.unassigned > 0 && (
              <p className="error">
                {formatNumber(state.medical.unassigned, lang)} {t.unassigned}
              </p>
            )}
          </section>
        )}

        {state.verdicts.length > 0 && (
          <section>
            <h2>{t.checks}</h2>
            <ul className="verdicts">
              {state.verdicts.map((v, i) => (
                <li key={i} className={`verdict verdict-${v.status}`}>
                  {t.steps[v.gate as NodeName] ?? v.gate}: {t[v.status]}
                  {v.reasons.length > 0 && <span className="muted"> {v.reasons.join("; ")}</span>}
                </li>
              ))}
            </ul>
            {state.unresolved.length > 0 && (
              <>
                <h3>{t.unresolved}</h3>
                <ul className="unresolved">
                  {state.unresolved.map((u) => (
                    <li key={u}>{u}</li>
                  ))}
                </ul>
              </>
            )}
            <p className="muted small">{t.screening}</p>
          </section>
        )}

        {state.counterfactual_plans && state.counterfactual_plans.length > 0 && whatIfBaseline && (
          <section>
            <WhatIfView
              baseline={whatIfBaseline}
              scenarios={whatIfScenarios}
              onLaunch={handleWhatIfLaunch}
              t={t}
            />
          </section>
        )}

        {state.iap && runId && (
          <section>
            <IapButton runId={runId} t={t} />
          </section>
        )}

        {state.communications && (
          <section>
            <AlertsPanel comms={state.communications} t={t} />
          </section>
        )}

        {runId && (
          <section>
            <AssistantChat runId={runId} lang={lang} t={t} />
          </section>
        )}

        {runId && (
          <section>
            <AgentTraceView runId={runId} t={t} />
          </section>
        )}

        {showReplay && replayIncidentId && (
          <ReplayView
            incidentId={replayIncidentId}
            lang={lang}
            onClose={closeReplayView}
            onReplayAtTime={handleReplayAtTime}
          />
        )}
      </aside>
      <main className="stage">
        <MapView
          pin={pinShown}
          zones={zones}
          hospitals={hospitals}
          onPick={(p) => !busy && setPin(p)}
          label={t.pinHint}
        />
      </main>
    </div>
  );
}
