import { createPortal } from "react-dom";
import { Media } from "./Inputs";
import { Dialog } from "./Journey";
import { empty } from "./report";
import { words } from "./words";
import { type CSSProperties, type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AgentTraceView } from "./AgentTraceView";
import { AlertsPanel } from "./AlertsPanel";
import {
  type CityProfile,
  type CounterfactualPlan,
  type Fact,
  type Health,
  type LatLon,
  type NodeName,
  type NodeStatus,
  type PhotoUpload,
  type RunState,
  friendlyError,
  getAgentTrace,
  getCity,
  getHealth,
  getWhatIfScenarios,
  postDecision,
  startIncident,
  useRun,
} from "./api";
import { AskAegis } from "./AskAegis";

import { CONSOLE, type ConsoleCopy } from "./consoleCopy";
import { formatNumber, hospitalLabel, type Lang, shortRef, STRINGS } from "./i18n";
import { IapButton } from "./IapButton";
import { IconChevron, IconClose, IconMenu, IconShieldCheck } from "./icons";
import { useReducedMotion } from "./hooks";
import { LanguageSwitch, Menu, Placard } from "./Landing";
import { LogoMark } from "./Logo";
import { MapLegend } from "./MapLegend";
import { MapGuard } from "./MapGuard";
import { VoiceReport } from "./VoiceReport";
import { CALL_SIGNS, SITE } from "./site";
import { WhatIfView } from "./WhatIfView";
import "./console.css";

export type ConsoleMode = "live" | "replay" | "what-if" | "city" | "alerts";

const MODES: { mode: ConsoleMode; hash: string }[] = [
  { mode: "live", hash: "#/console/model" },
  { mode: "replay", hash: "#/console/replay" },
  { mode: "what-if", hash: "#/console/what-if" },
  { mode: "city", hash: "#/console/city" },
  { mode: "alerts", hash: "#/console/alerts" },
];

/** The graph nodes each call sign answers for. LEDGER is read from the run's trace. */
const AGENT_NODES: Record<(typeof CALL_SIGNS)[number], NodeName[]> = {
  "AEGIS-INTAKE": ["intake"],
  "AEGIS-VISION": ["vision"],
  "AEGIS-CONTEXT": ["context"],
  "AEGIS-HAZARD": ["hazard"],
  "AEGIS-EXPOSURE": ["exposure"],
  "AEGIS-MED": ["medical"],
  "AEGIS-WHATIF": ["counterfactual"],
  "AEGIS-PLAN": ["planner"],
  "AEGIS-COMMS": ["communications"],
  "AEGIS-GUARDIAN": ["gate1", "gate2", "gate3"],
  "AEGIS-LEDGER": [],
};

type AgentState = "idle" | "working" | "done" | "failed";
type Phase = "idle" | "running" | "done" | "blocked" | "failed";

function nodeState(statuses: (NodeStatus | undefined)[], phase: Phase): AgentState {
  if (statuses.some((s) => s === "failed")) return "failed";
  if (statuses.some((s) => s === "running")) return "working";
  if (statuses.length > 0 && statuses.every((s) => s === "done")) return "done";
  if (statuses.some((s) => s === "done")) return phase === "running" ? "working" : "done";
  return "idle";
}

function useRailWidth(): number {
  const query = "(min-width: 1920px)";
  const [wide, setWide] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide ? 380 : 320;
}

function useNarrow(): boolean {
  const query = "(max-width: 720px)";
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return narrow;
}

function sheetFor(viewport: number): number {
  return Math.max(220, Math.min(Math.round(viewport * 0.46), 360));
}

/** Height of the phone bottom sheet: enough to read, never more than half the screen. */
function useSheetHeight(active: boolean): number {
  const [viewport, setViewport] = useState(() => window.innerHeight);
  useEffect(() => {
    const read = () => setViewport(window.innerHeight);
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, []);
  return active ? sheetFor(viewport) : 0;
}

const UNITS: Record<Lang, { m: string; ms: string }> = {
  ar: { m: "م", ms: "م/ث" },
  en: { m: "m", ms: "m/s" },
  fr: { m: "m", ms: "m/s" },
  de: { m: "m", ms: "m/s" },
  it: { m: "m", ms: "m/s" },
};
const metres = (m: number, lang: Lang) => `${formatNumber(m, lang)} ${UNITS[lang].m}`;

/** One line per agent, built only from what the run produced. */
function lastAction(
  sign: (typeof CALL_SIGNS)[number],
  s: RunState,
  ledgerEntries: number | null,
  c: ConsoleCopy,
  lang: Lang,
  state: AgentState,
): string {
  const unknown = c.factStatus.unknown;
  const a = c.action;
  switch (sign) {
    case "AEGIS-INTAKE":
      return s.record
        ? a.intake(
            factValue("incident_class", s.record.incident_class, lang) ?? unknown,
            factValue("substance", s.record.substance, lang) ?? unknown,
          )
        : "";
    case "AEGIS-VISION": {
      if (state !== "done") return "";
      const v = s.vision;
      if (!v || v.photos.length === 0) return a.vision;
      const seen = [v.fire ? c.photo.fire : "", v.smoke ? c.photo.smoke : ""].filter(Boolean).join(", ");
      return seen ? a.visionSeen(formatNumber(v.photos.length, lang), seen) : c.photo.clear;
    }
    case "AEGIS-CONTEXT":
      return s.conditions
        ? a.context(
            formatNumber(s.conditions.wind_speed_m_s, lang, 1),
            formatNumber(s.conditions.wind_from_deg, lang),
            s.conditions.stability,
          )
        : "";
    case "AEGIS-HAZARD": {
      if (!s.hazard) return "";
      const far = Math.max(0, ...s.hazard.zones.map((z) => z.distance_m ?? 0));
      return a.hazard(formatNumber(s.hazard.zones.length, lang), formatNumber(far, lang));
    }
    case "AEGIS-EXPOSURE": {
      if (!s.exposure) return "";
      const low = s.exposure.zones.reduce((t, z) => t + z.population_low, 0);
      const high = s.exposure.zones.reduce((t, z) => t + z.population_high, 0);
      return a.exposure(formatNumber(low, lang), formatNumber(high, lang));
    }
    case "AEGIS-MED":
      if (!s.medical) return "";
      return s.medical.casualties_planned > 0
        ? a.medical(
            formatNumber(s.medical.casualties_planned, lang),
            formatNumber(s.medical.assignments.filter((h) => h.patients > 0).length, lang),
          )
        : a.medicalNone(formatNumber(s.medical.assignments.length, lang));
    case "AEGIS-WHATIF":
      return s.counterfactual_plans ? a.whatif(formatNumber(s.counterfactual_plans.length, lang)) : "";
    case "AEGIS-PLAN":
      return s.iap
        ? a.plan(formatNumber(s.iap.closures.length, lang), formatNumber(s.iap.response_routes.length, lang))
        : "";
    case "AEGIS-COMMS": {
      if (!s.communications) return "";
      const all = [...s.communications.commander_brief, ...s.communications.public_alerts];
      return a.comms(
        formatNumber(all.length, lang),
        formatNumber(new Set(all.map((m) => m.lang)).size, lang),
      );
    }
    case "AEGIS-GUARDIAN":
      return s.verdicts.length > 0
        ? a.guardian(
            formatNumber(s.verdicts.filter((v) => v.status === "pass").length, lang),
            formatNumber(s.verdicts.length, lang),
          )
        : "";
    case "AEGIS-LEDGER":
      return ledgerEntries !== null ? a.ledger(formatNumber(ledgerEntries, lang)) : "";
  }
}

const FACT_KEYS = [
  "incident_class",
  "substance",
  "un_number",
  "place",
  "quantity_m3",
  "quantity_kg",
  "casualties_reported",
  "vehicles_involved",
  "time_reported",
] as const;

function factValue(key: string, f: Fact<unknown>, lang: Lang): string | null {
  const v = f.value ?? f.planning_value;
  if (v === null || v === undefined) return null;
  if (typeof v === "number") return formatNumber(v, lang, Number.isInteger(v) ? 0 : 1);
  const t = STRINGS[lang];
  const text = String(v);
  if (key === "incident_class") return t.classes[text] ?? text.replace(/_/g, " ");
  if (key === "substance") return t.substances[text] ?? text.replace(/_/g, " ");
  return text;
}

interface Props {
  lang: Lang;
  setLang: (l: Lang) => void;
  mode: ConsoleMode;
  runId: string | null;
  setRunId: (id: string | null) => void;
}

export function Console({ lang, setLang, mode, runId, setRunId }: Props) {
  const c = CONSOLE[lang];
  const site = SITE[lang];
  const t = STRINGS[lang];
  const reduced = useReducedMotion();
  const railWidth = useRailWidth();
  const narrow = useNarrow();
  const sheet = useSheetHeight(narrow);

  const [menuOpen, setMenuOpen] = useState(false);
  const [startOpen, setStartOpen] = useState(true);
  const [endOpen, setEndOpen] = useState(true);
  const [settled, setSettled] = useState(false);
  const [health, setHealth] = useState<Health | null>(null);
  const [healthError, setHealthError] = useState(false);
  const [text, setText] = useState("");
  const [point, setPoint] = useState("");
  const [picked, setPicked] = useState<LatLon | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [photo, setPhoto] = useState<PhotoUpload | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  useEffect(
    () => () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    },
    [photoUrl],
  );
  const [reviewPhoto, openPhoto] = useState(false);
  const [traceOpen, setTraceOpen] = useState(false);
  const traceCloseRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!traceOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    traceCloseRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setTraceOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [traceOpen]);
  const [ledgerEntries, setLedgerEntries] = useState<number | null>(null);
  const [whatIf, setWhatIf] = useState<{
    baseline: CounterfactualPlan;
    scenarios: CounterfactualPlan[];
    stress: import("./api").Stress[];
  } | null>(null);
  const revision = useRef(0);
  const [selection, setSelection] = useState<string | null>(null);
  const pending = useRef(false);
  const [decision, setDecision] = useState<"approved" | "failed" | null>(null);
  const [city, setCity] = useState<CityProfile | null>(null);
  // The failure itself is kept, so its message follows a language switch.
  const [cityError, setCityError] = useState<unknown>(null);
  const [cityLoading, setCityLoading] = useState(false);
  // Only the answer to the latest click is shown; a slow earlier lookup is dropped.
  const cityRequest = useRef(0);

  const { state, nodes, phase } = useRun(runId);

  // The twin loads in the background after the server starts; poll until it is ready.
  useEffect(() => {
    let alive = true;
    let timer = 0;
    const poll = () => {
      getHealth()
        .then((h) => {
          if (!alive) return;
          setHealth(h);
          setHealthError(false);
          if (h.twin.status !== "ready") timer = window.setTimeout(poll, 3000);
        })
        .catch(() => {
          if (!alive) return;
          setHealthError(true);
          timer = window.setTimeout(poll, 3000);
        });
    };
    poll();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, []);

  // Menu links are hash links; leaving the page closes the menu.
  useEffect(() => {
    const close = () => setMenuOpen(false);
    window.addEventListener("hashchange", close);
    return () => window.removeEventListener("hashchange", close);
  }, []);

  // Counts the ledger and fetches the what-if scenarios once the run has finished.
  const runKey = `${runId ?? ""}|${phase}`;
  const [resultsKey, setResultsKey] = useState(runKey);
  if (resultsKey !== runKey) {
    setResultsKey(runKey);
    setLedgerEntries(null);
    setWhatIf(null);
    setDecision(null);
    setSelection(null);
  }
  useEffect(() => {
    if (!runId || (phase !== "done" && phase !== "blocked")) return;
    let alive = true;
    getAgentTrace(runId)
      .then((tr) => alive && setLedgerEntries(tr.ledger_entries.length))
      .catch(() => undefined);
    revision.current = 0;
    fetch("/api/v1/incidents/" + runId + "/decision")
      .then((r) => r.json())
      .then((value) => {
        if (alive && value.revision) {
          revision.current = value.revision;
          setSelection(value.note.slice(5));
          setDecision(value.decision === "approve" ? "approved" : null);
        }
      })
      .catch(() => undefined);
    getWhatIfScenarios(runId)
      .then((w) => alive && setWhatIf(w))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [runId, phase]);

  const twinReady = health?.twin.status === "ready";
  const statusLine = healthError
    ? t.serverDown
    : !health
      ? t.checking
      : !twinReady
        ? t.twinLoading
        : health.models.configured
          ? t.modelsLive
          : t.modelsCached;

  const pin = state.record?.location.value ?? picked;
  const zones = useMemo(() => state.hazard?.zones ?? [], [state.hazard]);
  const hospitals = useMemo(() => state.medical?.assignments ?? [], [state.medical]);
  const closures = useMemo(() => state.iap?.closures ?? [], [state.iap]);
  const routes = useMemo(() => state.iap?.response_routes ?? [], [state.iap]);
  const digits = useCallback((n: number) => formatNumber(n, lang), [lang]);
  const padding = useMemo(
    () =>
      narrow
        ? { left: 0, right: 0, top: 148, bottom: sheet + 96 }
        : {
            left: startOpen ? railWidth : 0,
            right: endOpen ? railWidth : 0,
            top: 72,
            bottom: 140,
          },
    [narrow, sheet, startOpen, endOpen, railWidth],
  );
  // Rails sit on the start side and end side; in Arabic those are right and left.
  const mapPadding = useMemo(
    () => (lang === "ar" ? { ...padding, left: padding.right, right: padding.left } : padding),
    [padding, lang],
  );

  const onPick = useCallback(
    (p: LatLon) => {
      if (mode !== "city" && runId) return;
      setPicked(p);
      setPoint(p.lat.toFixed(5) + ", " + p.lon.toFixed(5));
      if (mode === "city") {
        const request = ++cityRequest.current;
        const current = () => request === cityRequest.current;
        setCity(null);
        setCityError(null);
        setCityLoading(true);
        getCity(p.lat, p.lon)
          .then((profile) => current() && setCity(profile))
          .catch((e: unknown) => current() && setCityError(e ?? new Error("city")))
          .finally(() => current() && setCityLoading(false));
      }
    },
    [mode, runId],
  );
  const onSettled = useCallback(() => setSettled(true), []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || !text.trim() || !twinReady || (point.trim() && !picked)) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const id = await startIncident({
        reports: [
          {
            text: text.trim(),
            lang,
            lat: picked?.lat ?? null,
            lon: picked?.lon ?? null,
            photo_id: photo?.id ?? null,
          },
        ],
        mode: "live",
      });
      setRunId(id);
    } catch {
      setSubmitError(c.submitFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const clearPhoto = () => {
    if (photo) void fetch("/api/v1/photos/" + photo.id, { method: "DELETE" }).catch(() => {});
    setPhoto(null);

    setPhotoUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
  };

  const photoLabel = (label: "smoke" | "fire", confidence: number) =>
    `${label === "fire" ? c.photo.fire : c.photo.smoke} ${formatNumber(Math.round(confidence * 100), lang)}%`;

  const reset = () => {
    setRunId(null);
    setText("");
    setPoint("");
    setPicked(null);
    clearPhoto();
    setTraceOpen(false);
  };

  const launchPlan = async (intervention: string) => {
    if (!runId || pending.current) return;
    pending.current = true;
    setDecision(null);
    try {
      const saved = await postDecision(runId, {
        revision: revision.current,
        decision: "approve",
        note: `plan:${intervention}`,
      });
      revision.current = saved.revision;
      setSelection(intervention);
      setDecision("approved");
    } catch {
      setDecision("failed");
    } finally {
      pending.current = false;
    }
  };

  const agents = CALL_SIGNS.map((sign) => {
    const names = AGENT_NODES[sign];
    let st: AgentState;
    if (sign === "AEGIS-LEDGER") {
      st =
        ledgerEntries !== null
          ? "done"
          : phase === "running"
            ? "working"
            : phase === "failed"
              ? "failed"
              : "idle";
    } else {
      st = nodeState(
        names.map((n) => nodes[n]),
        phase,
      );
    }
    return { sign, state: st, action: lastAction(sign, state, ledgerEntries, c, lang, st) };
  });

  const un = state.record?.un_number.value ?? null;
  const hasRun = runId !== null;

  const incidentRail = (
    <aside
      className={`console-rail console-rail-start${startOpen ? "" : " is-collapsed"}`}
      aria-label={c.incidentRail}
    >
      <div className="console-rail-head">
        <h2>{c.incidentRail}</h2>
        <button
          type="button"
          className="console-rail-toggle"
          onClick={() => setStartOpen((o) => !o)}
          aria-expanded={startOpen}
          aria-label={`${c.incidentRail} · ${startOpen ? c.collapse : c.expand}`}
          title={startOpen ? c.collapse : c.expand}
        >
          <IconChevron />
        </button>
      </div>
      {startOpen && (
        <div className="console-rail-body" tabIndex={0} role="region" aria-label={c.incidentRail}>
          {!hasRun ? (
            <form className="console-report" onSubmit={submit}>
              <label htmlFor="console-report-text">{c.report}</label>
              <p className="console-hint">{c.reportHint}</p>
              <textarea
                id="console-report-text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t.reportPlaceholder}
                rows={5}
                dir="auto"
              />
              <label>
                Latitude, Longitude
                <input
                  value={point}
                  placeholder="lat, lon"
                  onChange={(e) => {
                    const v = e.target.value;
                    setPoint(v);
                    const [a, b] = v.split(",");
                    const lat = Number(a),
                      lon = Number(b);
                    setPicked(
                      a?.trim() && b?.trim() && Math.abs(lat) <= 90 && Math.abs(lon) <= 180
                        ? { lat, lon }
                        : null,
                    );
                  }}
                />
              </label>
              <div className="console-photo">
                {!photo && (
                  <button type="button" className="console-photo-attach" onClick={() => openPhoto(true)}>
                    {c.photo.attach}
                  </button>
                )}
                {reviewPhoto &&
                  createPortal(
                    <div className="journey ax-media">
                      <Dialog title={words(lang)("photo")} close={() => openPhoto(false)}>
                        <Media
                          lang={lang}
                          t={words(lang)}
                          kind="photo"
                          close={() => openPhoto(false)}
                          d={empty()}
                          change={() => {}}
                          attach={(data, file) => {
                            setPhoto(data);
                            setPhotoUrl(URL.createObjectURL(file));
                          }}
                        />
                      </Dialog>
                    </div>,
                    document.body,
                  )}
                {photo && photoUrl && (
                  <figure className="console-photo-preview">
                    <div className="console-photo-frame" dir="ltr">
                      <img src={photoUrl} alt={c.photo.alt} />
                      {photo.detections.map((d, i) => (
                        <span
                          key={i}
                          className={`console-photo-box is-${d.label}`}
                          style={{
                            left: `${d.box[0] * 100}%`,
                            top: `${d.box[1] * 100}%`,
                            width: `${(d.box[2] - d.box[0]) * 100}%`,
                            height: `${(d.box[3] - d.box[1]) * 100}%`,
                          }}
                        >
                          <em>{photoLabel(d.label, d.confidence)}</em>
                        </span>
                      ))}
                    </div>
                    <figcaption>
                      {photo.detections.length === 0
                        ? c.photo.clear
                        : `${photo.model}: ${photo.detections.map((d) => photoLabel(d.label, d.confidence)).join(", ")}`}
                    </figcaption>
                    <button type="button" className="console-photo-remove" onClick={clearPhoto}>
                      {c.photo.remove}
                    </button>
                  </figure>
                )}
              </div>
              <VoiceReport lang={lang} text={text} replace={setText} />
              <p className="console-hint">
                {picked ? (
                  <>
                    {c.pinSet}{" "}
                    <bdi dir="ltr">
                      {formatNumber(picked.lat, lang, 4)}, {formatNumber(picked.lon, lang, 4)}
                    </bdi>
                  </>
                ) : (
                  c.pinNone
                )}
              </p>
              <p className="console-hint">{words(lang)("analysisConsent")}</p>
              <button
                type="submit"
                className="console-start"
                disabled={!twinReady || submitting || !text.trim() || !!(point.trim() && !picked)}
              >
                {submitting ? t.starting : t.start}
              </button>
              <p className="console-status" role="status">
                {statusLine}
              </p>
              {submitError && <p className="console-error">{submitError}</p>}
            </form>
          ) : (
            <IncidentFacts
              state={state}
              runId={runId}
              c={c}
              t={t}
              lang={lang}
              onReset={reset}
              phase={phase}
              onTrace={narrow ? () => setTraceOpen(true) : undefined}
            />
          )}
        </div>
      )}
    </aside>
  );

  const agentRail = (
    <aside
      className={`console-rail console-rail-end${endOpen ? "" : " is-collapsed"}`}
      aria-label={c.agentRail}
    >
      <div className="console-rail-head">
        <h2>
          {c.agentRail}
          <span className="console-rail-count">
            {formatNumber(agents.filter((a) => a.state === "done").length, lang)}/
            {formatNumber(agents.length, lang)}
          </span>
        </h2>
        <button
          type="button"
          className="console-rail-toggle"
          onClick={() => setEndOpen((o) => !o)}
          aria-expanded={endOpen}
          aria-label={`${c.agentRail} · ${endOpen ? c.collapse : c.expand}`}
          title={endOpen ? c.collapse : c.expand}
        >
          <IconChevron />
        </button>
      </div>
      {endOpen && (
        <ol aria-label={c.agentRail} className={`console-agents${settled ? " is-settled" : ""}`}>
          {agents.map((a, i) => (
            <li key={a.sign} style={{ "--i": i } as CSSProperties}>
              <button
                type="button"
                className="console-agent"
                onClick={() => runId && setTraceOpen(true)}
                disabled={!runId}
                aria-label={`${c.agents[a.sign][0]}: ${c.state[a.state]}. ${a.action || c.agents[a.sign][1]}`}
                title={a.action || c.agents[a.sign][1]}
              >
                <span className={`console-agent-dot state-${a.state}`} aria-hidden="true" />
                <span className="console-agent-name">{c.agents[a.sign][0]}</span>
                <span className={`console-agent-state state-${a.state}`}>{c.state[a.state]}</span>
                <span className="console-agent-action">
                  <bdi>{a.action || c.agents[a.sign][1]}</bdi>
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );

  const modePanel =
    mode === "live" ? null : (
      <section className="console-panel" tabIndex={0} aria-label={modeLabel(mode, c, site)}>
        {mode === "what-if" &&
          (whatIf?.baseline ? (
            <WhatIfView
              baseline={whatIf.baseline}
              scenarios={whatIf.scenarios}
              stress={whatIf.stress}
              saved={selection}
              onLaunch={launchPlan}
              status={decision ? (decision === "approved" ? c.planApproved : c.planFailed) : null}
              lang={lang}
              t={t}
            />
          ) : (
            <div className="console-empty">
              <h2>{modeLabel(mode, c, site)}</h2>
              <p className="console-hint">{c.whatIfWaiting}</p>
              {!runId && (
                <a className="console-empty-cta" href="#/console/replay">
                  {c.replayCta}
                </a>
              )}
            </div>
          ))}
        {mode === "city" && (
          <div className="console-city">
            <h2>{c.city.title}</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const values = point.split(",").map((s) => s.trim());
                if (
                  values.length === 2 &&
                  values.every(Boolean) &&
                  Math.abs(+values[0]) <= 90 &&
                  Math.abs(+values[1]) <= 180
                )
                  onPick({ lat: +values[0], lon: +values[1] });
                else setCityError(Error());
              }}
            >
              <label>
                {words(lang)("place")}
                <input
                  dir="ltr"
                  placeholder="lat, lon"
                  value={point}
                  onChange={(e) => {
                    cityRequest.current++;
                    setPoint(e.target.value);
                    setPicked(null);
                    setCity(null);
                    setCityLoading(false);
                  }}
                />
              </label>
              <button className="console-voice-button">{words(lang)("lookup")}</button>
            </form>
            {!city && cityError == null && (
              <p className="console-hint" role="status">
                {cityLoading ? c.city.loading : c.city.hint}
              </p>
            )}
            {cityError != null && <p className="console-error">{friendlyError(cityError, c.errors)}</p>}
            {city && (
              <>
                <dl className="console-dl">
                  <div className="console-fact">
                    <dt>{c.city.source}</dt>
                    <dd>
                      {city.source === "twin"
                        ? c.city.sourceTwin
                        : city.source === "openstreetmap"
                          ? c.city.sourceOsm
                          : c.city.sourceNone}
                    </dd>
                  </div>
                  {city.source !== "none" && (
                    <>
                      <div className="console-fact">
                        <dt>{city.covered ? c.city.roads : c.city.roadsNear}</dt>
                        <dd>{formatNumber(city.road_segments, lang)}</dd>
                      </div>
                      <div className="console-fact">
                        <dt>{c.city.residents}</dt>
                        <dd>
                          {city.residents === null ? c.city.noResidents : formatNumber(city.residents, lang)}
                        </dd>
                      </div>
                      <div className="console-fact">
                        <dt>{city.covered ? c.city.hospitals : c.city.hospitalsNear}</dt>
                        <dd>{formatNumber(city.hospital_count, lang)}</dd>
                      </div>
                    </>
                  )}
                  <div className="console-fact">
                    <dt>{c.city.radius}</dt>
                    <dd>{metres(city.radius_m, lang)}</dd>
                  </div>
                  {city.twin_id && (
                    <div className="console-fact">
                      <dt>{c.city.twin}</dt>
                      <dd dir="ltr">{shortRef(city.twin_id)}</dd>
                    </div>
                  )}
                </dl>
                {city.hospitals.length > 0 && (
                  <>
                    <h3 className="console-city-sub">{c.city.nearest}</h3>
                    <ul className="console-city-list">
                      {city.hospitals.map((h) => (
                        <li key={h.id}>
                          <span dir="auto">{hospitalLabel(h.name, lang)}</span>
                          <span className="console-city-dist">
                            {metres(h.distance_m, lang)}
                            {h.burn_capable && ` · ${c.city.burn}`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {!city.covered && (
                  <p className="console-hint">
                    {city.source === "none" ? c.city.unreachable : c.city.outside}{" "}
                    {city.covered_areas
                      .map((a) => (lang === "ar" ? a.label_ar : a.label_en))
                      .join(lang === "ar" ? "، " : ", ")}
                  </p>
                )}
              </>
            )}
          </div>
        )}
        {mode === "alerts" &&
          (state.communications && runId ? (
            <>
              <AlertsPanel comms={state.communications} lang={lang} t={t} />
              <IapButton runId={runId} lang={lang} t={t} />
            </>
          ) : (
            <div className="console-empty">
              <h2>{modeLabel(mode, c, site)}</h2>
              <p className="console-hint">{c.alertsWaiting}</p>
              {!runId && (
                <a className="console-empty-cta" href="#/console/replay">
                  {c.replayCta}
                </a>
              )}
            </div>
          ))}
      </section>
    );

  // On a phone the mode tabs scroll sideways: keep the active one in view.
  useEffect(() => {
    document
      .querySelector('.console-modes [aria-current="page"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [mode, narrow]);

  return (
    <div
      className={`console${narrow ? " is-narrow" : ""}`}
      style={narrow ? ({ "--sheet": `${sheet}px` } as CSSProperties) : undefined}
    >
      <h1 className="visually-hidden">AEGIS X: {SITE[lang].positioning}</h1>
      <header className="site-header console-header">
        <button
          type="button"
          className="site-menu-button"
          aria-label={site.menu}
          onClick={() => setMenuOpen(true)}
          aria-expanded={menuOpen}
          aria-controls="site-menu"
        >
          <IconMenu />
          <span>{site.menu}</span>
        </button>
        <div className="console-header-middle">
          <a href="#/" className="site-mark" aria-label={site.home}>
            <LogoMark size={28} />
            <span>AEGIS X</span>
          </a>
          {un && <Placard un={un} />}
          <nav className="console-modes" aria-label={c.map}>
            {MODES.map((m) => (
              <a key={m.mode} href={m.hash} aria-current={m.mode === mode ? "page" : undefined}>
                {modeLabel(m.mode, c, site)}
              </a>
            ))}
          </nav>
        </div>
        <LanguageSwitch lang={lang} setLang={setLang} label={site.language} />
      </header>
      {menuOpen && <Menu lang={lang} copy={site} onClose={() => setMenuOpen(false)} />}

      <div className="console-work">
        <div className="console-geo">
          <MapGuard
            lang={lang}
            pin={mode === "city" ? picked : pin}
            zones={mode === "city" ? [] : zones}
            hospitals={mode === "city" ? [] : hospitals}
            closures={mode === "city" ? [] : closures}
            routes={mode === "city" ? [] : routes}
            digits={digits}
            wind={state.conditions ?? null}
            padding={mapPadding}
            reduced={reduced}
            onPick={onPick}
            onSettled={onSettled}
            label={c.map}
          />
          <MapLegend
            copy={c.legend}
            incident={pin !== null}
            zones={mode !== "city" && zones.length > 0}
            hospital={hospitals.length > 0 ? digits(1) : null}
            closure={closures.length > 0}
            route={routes.some((r) => r.path.length > 1)}
            smoke={state.conditions != null}
            compact={narrow}
            style={{ insetInlineStart: 10 }}
          />
        </div>
        {(!narrow || mode === "live") && incidentRail}
        {agentRail}
        {modePanel}
      </div>

      {traceOpen && runId && (
        <div className="console-trace" role="dialog" aria-modal="true" aria-label={c.openTrace}>
          <button
            ref={traceCloseRef}
            type="button"
            className="console-trace-close"
            onClick={() => setTraceOpen(false)}
          >
            <IconClose />
            <span>{c.closeTrace}</span>
          </button>
          <AgentTraceView runId={runId} lang={lang} t={t} c={c} />
        </div>
      )}

      {runId && !traceOpen && <AskAegis key={runId} lang={lang} runId={runId} />}
    </div>
  );
}

/** The Guardian reports problems as short English sentences; show them in the reader's language. */
function localizeIssue(raw: string, c: ConsoleCopy, lang: Lang): string {
  const i = c.issues;
  const num = (value: string) => formatNumber(Number(value), lang);
  if (raw.startsWith("location unknown")) return i.locationUnknown;
  if (raw.startsWith("location outside")) return i.locationOutside;
  if (raw.startsWith("substance ")) return i.substanceUnknown;
  let m = /^UN number (\d+) is not in/.exec(raw);
  if (m) return i.unUnknown(m[1]);
  m = /^UN number (\d+) does not match/.exec(raw);
  if (m) return i.unMismatch(m[1]);
  m = /^(\d+) casualties without a hospital place/.exec(raw);
  if (m) return i.noHospitalPlace(num(m[1]));
  if (/^Route to .* red zone$/.test(raw)) return i.routeRedZone;
  if (/^Closure point .* outside the red zone$/.test(raw)) return i.closureOutside;
  if (/^Only \d+ sectors assigned/.test(raw)) return i.sectorsShort;
  if (raw === "Incident commander not assigned") return i.noCommander;
  if (raw.startsWith("Casualties reported but no hospital")) return i.noReceiving;
  return lang === "en" ? raw : i.other;
}

function modeLabel(mode: ConsoleMode, c: ConsoleCopy, site: (typeof SITE)[Lang]): string {
  switch (mode) {
    case "live":
      return c.live;
    case "replay":
      return site.modeNames.replay;
    case "what-if":
      return site.modeNames.whatIf;
    case "city":
      return site.modeNames.city;
    case "alerts":
      return site.modeNames.alerts;
  }
}

function IncidentFacts({
  state,
  runId,
  c,
  t,
  lang,
  phase,
  onReset,
  onTrace,
}: {
  state: RunState;
  runId: string | null;
  c: ConsoleCopy;
  t: (typeof STRINGS)[Lang];
  lang: Lang;
  phase: Phase;
  onReset: () => void;
  onTrace?: () => void;
}) {
  const [error, fail] = useState(false);
  const record = state.record;
  const exposureByLevel = new Map(
    (state.exposure?.zones ?? []).filter((z) => z.kind === "cordon").map((z) => [z.level, z]),
  );
  return (
    <div className="console-facts">
      {/* The plan PDF sits first: it is what a crew takes away once the plan is ready. */}
      {state.iap && runId && phase !== "running" && <IapButton runId={runId} lang={lang} t={t} />}
      {state.verdicts.length > 0 && (
        // The Guardian's tally up front: how many checks passed and how many unsupported claims it held back.
        <section className="console-guard" title={c.agents["AEGIS-GUARDIAN"][1]}>
          <IconShieldCheck />
          <div>
            <p className="console-guard-head">
              <strong>{c.agents["AEGIS-GUARDIAN"][0]}</strong>
              <span>
                {c.action.guardian(
                  formatNumber(state.verdicts.filter((v) => v.status === "pass").length, lang),
                  formatNumber(state.verdicts.length, lang),
                )}
              </span>
            </p>
            <p className="console-caught" role="status">
              {c.caught(
                formatNumber(
                  state.verdicts
                    .filter((v) => v.status !== "pass")
                    .reduce((n, v) => n + Math.max(v.reasons.length, 1), 0),
                  lang,
                ),
              )}
            </p>
          </div>
        </section>
      )}
      {record && (
        <section>
          <h3>{c.facts}</h3>
          <dl className="console-dl">
            {FACT_KEYS.map((k) => {
              const f = record[k] as Fact<unknown>;
              const v = factValue(k, f, lang);
              if (v === null && f.status === "unknown") return null;
              return (
                <div key={k} className="console-fact">
                  <dt>{t.fields[k]}</dt>
                  <dd>
                    <span dir="auto">{v ?? c.factStatus.unknown}</span>
                    <span className={`console-chip status-${f.status}`}>{c.factStatus[f.status]}</span>
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      )}
      {state.hazard && state.hazard.zones.length > 0 && (
        <section>
          <h3>{c.zones}</h3>
          <dl className="console-dl">
            {state.hazard.zones.map((z, i) => {
              const level = z.kind === "advisory" ? "advisory" : z.level;
              const exp = z.kind === "cordon" ? exposureByLevel.get(z.level) : undefined;
              return (
                <div key={`${z.model}-${z.level}-${i}`} className="console-fact">
                  <dt>
                    <span className={`console-swatch zone-${level}`} aria-hidden="true" />
                    {c.zoneLevel[level]}
                  </dt>
                  <dd>
                    <span>{z.distance_m !== null ? metres(z.distance_m, lang) : c.factStatus.unknown}</span>
                    {exp && (
                      <span className="console-sub">
                        {c.people}: {formatNumber(exp.population_low, lang)}–
                        {formatNumber(exp.population_high, lang)}
                      </span>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      )}
      {state.conditions && (
        <section>
          <h3>{c.conditions}</h3>
          <dl className="console-dl">
            <div className="console-fact">
              <dt>{STRINGS[lang].wind}</dt>
              <dd>
                <span>
                  {formatNumber(state.conditions.wind_speed_m_s, lang, 1)} {UNITS[lang].ms}
                </span>
                <span className="console-sub">{formatNumber(state.conditions.wind_from_deg, lang)}°</span>
              </dd>
            </div>
            <div className="console-fact">
              <dt>{STRINGS[lang].stability}</dt>
              <dd>
                <span>{state.conditions.stability}</span>
              </dd>
            </div>
            <div className="console-fact">
              <dt>{c.temperature}</dt>
              <dd>
                <span>{formatNumber(state.conditions.temperature_c, lang, 1)} °C</span>
                <a
                  className="console-sub"
                  href={state.conditions.source_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {state.conditions.source}
                </a>
              </dd>
            </div>
          </dl>
        </section>
      )}
      {state.medical && state.medical.assignments.length > 0 && (
        <section>
          <h3>{c.hospitals}</h3>
          <dl className="console-dl">
            {state.medical.assignments.map((h, i) => (
              <div key={h.hospital_id} className="console-fact">
                <dt>
                  {/* The same number marks this hospital on the map. */}
                  <span className="console-rank" aria-hidden="true">
                    {formatNumber(i + 1, lang)}
                  </span>
                  <span dir="auto">{hospitalLabel(h.name, lang)}</span>
                </dt>
                <dd>
                  {h.patients > 0 && (
                    <span>
                      {formatNumber(h.patients, lang)} / {formatNumber(h.capacity, lang)} {c.beds}
                    </span>
                  )}
                  <span className="console-sub">
                    {formatNumber(Math.round(h.travel_time_s / 60), lang)} {t.minutes}
                    {h.burn_capable ? `, ${c.burn}` : ""}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {state.unresolved.length > 0 && (
        <section>
          <h3>{c.unresolved}</h3>
          <ul className="console-unresolved">
            {[...new Set(state.unresolved.map((u) => localizeIssue(u, c, lang)))].map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        </section>
      )}
      {onTrace && (
        <button type="button" className="btn-ghost console-trace-open" onClick={onTrace}>
          {c.openTrace}
        </button>
      )}
      {phase !== "running" && (
        <>
          <button type="button" className="console-start console-reset" onClick={onReset}>
            {c.report}
          </button>
          {runId && (
            <button
              type="button"
              className="console-voice-button"
              onClick={async () => {
                if (!window.confirm(words(lang)("discard") + "?")) return;
                try {
                  const r = await fetch("/api/v1/incidents/" + runId, { method: "DELETE" });
                  if (!r.ok) throw Error();
                  onReset();
                } catch {
                  fail(true);
                }
              }}
            >
              {words(lang)("discard")}
            </button>
          )}
          {error && <p role="alert">{words(lang)("unavailable")}</p>}
        </>
      )}
      {phase === "running" && (
        <p className="console-status" role="status">
          {t.traceStatuses.running}
        </p>
      )}
      {phase === "blocked" && <p className="console-error">{t.blocked}</p>}
    </div>
  );
}
