import { useEffect, useState } from "react";

export type FactStatus = "confirmed" | "reported" | "conflicting" | "unknown";

export interface Fact<T> {
  value: T | null;
  status: FactStatus;
  sources: string[];
  candidates: { value: T; source: string }[];
  planning_value: T | null;
  rule: string | null;
  ask_commander: boolean;
  reason: string | null;
}

export interface LatLon {
  lat: number;
  lon: number;
}

export interface IncidentRecord {
  location: Fact<LatLon>;
  place: Fact<string>;
  incident_class: Fact<string>;
  substance: Fact<string>;
  un_number: Fact<string>;
  quantity_m3: Fact<number>;
  quantity_kg: Fact<number>;
  casualties_reported: Fact<number>;
  vehicles_involved: Fact<number>;
  time_reported: Fact<string>;
}

export interface GeoZone {
  model: string;
  hazard_class: string;
  kind: "cordon" | "advisory";
  level: "red" | "orange" | "yellow";
  threshold: number;
  threshold_unit: string;
  distance_m: number | null;
  polygon: [number, number][];
}

export interface Conditions {
  temperature_c: number;
  relative_humidity_pct: number;
  wind_speed_m_s: number;
  wind_from_deg: number;
  stability: string;
  source: string;
  source_url: string;
  observed_at: string;
}

export interface HazardAssessment {
  source: LatLon;
  zones: GeoZone[];
  notes: string[];
  results: { model: string; assumptions: string[]; references: string[] }[];
}

export interface ZoneExposure {
  model: string;
  kind: "cordon" | "advisory";
  level: "red" | "orange" | "yellow";
  population_low: number;
  population_central: number;
  population_high: number;
  facilities: { id: string; kind: string; name: string }[];
  closed_roads: string[];
}

export interface HospitalAssignment {
  hospital_id: string;
  name: string;
  lat: number;
  lon: number;
  patients: number;
  travel_time_s: number;
  burn_capable: boolean | null;
  capacity: number;
  capacity_source: string;
}

export interface MedicalPlan {
  casualties_planned: number;
  casualties_basis: string;
  assignments: HospitalAssignment[];
  unassigned: number;
  notes: string[];
}

export type Stress = { removed: string; first: string[]; scores: Record<string, number> };
export interface CounterfactualPlan {
  rank: number;
  intervention: string;
  description: string;
  vehicles_entering_red: number;
  population_in_orange_low: number;
  population_in_orange_high: number;
  minutes_to_definitive_care: number;
  secondary_transfers: number;
  score: number;
  ledger_id: string;
}

export interface IncidentActionPlan {
  incident_id: string;
  timestamp: string;
  closures: { edge_id: number; lat: number; lon: number; road_name: string }[];
  detours: {
    closed_road: string;
    detour_via: string;
    estimated_delay_min: number;
    detour_length_km: number;
  }[];
  response_routes: {
    from: string;
    to: string;
    travel_time_min: number;
    patients: number;
    burn_capable: boolean | null;
    role: string;
    path: [number, number][];
  }[];
  sector_assignments: {
    sector: string;
    model: string;
    hazard: string;
    distance_m: number | null;
    population: number;
    closed_roads: string[];
    teams: string[];
  }[];
  weather_summary: string;
  resources: {
    patients_to_transport: number;
    hospitals_receiving: number;
    hospitals_on_standby: number;
    burn_capable_hospitals: number;
    closure_points: number;
    detours: number;
    sectors: number;
  };
  command: {
    incident_commander: string;
    operations_chief: string;
    safety_officer: string;
    liaison_officer: string;
  };
  notes: string[];
  ledger_id: string;
}

export interface AlertMessage {
  audience: "commander" | "public";
  channel: "brief" | "sms" | "push" | "social";
  lang: string;
  subject: string;
  body: string;
  source_ledger_ids: string[];
}

export interface CommunicationsPackage {
  commander_brief: AlertMessage[];
  public_alerts: AlertMessage[];
  ledger_id: string;
}

export interface Verdict {
  gate: string;
  status: "pass" | "return" | "block";
  attempt: number;
  reasons: string[];
}

export interface RunState {
  record?: IncidentRecord;
  conditions?: Conditions;
  hazard?: HazardAssessment;
  exposure?: { zones: ZoneExposure[] };
  medical?: MedicalPlan;
  counterfactual_plans?: CounterfactualPlan[];
  chosen_plan?: CounterfactualPlan | null;
  iap?: IncidentActionPlan;
  communications?: CommunicationsPackage;
  vision?: VisionSummary | null;
  verdicts: Verdict[];
  unresolved: string[];
}

export interface Detection {
  label: "smoke" | "fire";
  confidence: number;
  /** left, top, right, bottom as fractions of the image */
  box: [number, number, number, number];
}

export interface PhotoFinding {
  photo_id: string;
  report_id: string;
  fire: boolean;
  smoke: boolean;
  max_confidence: number;
  detections: Detection[];
  ledger_id: string;
}

export interface VisionSummary {
  model: string | null;
  photos: PhotoFinding[];
  fire: boolean;
  smoke: boolean;
  missing: string[];
}

export interface PhotoUpload {
  id: string;
  model: string;
  width: number;
  height: number;
  detections: Detection[];
}

export interface VisionCard {
  model: string;
  architecture: string;
  dataset: string;
  images: { train: number; val: number };
  classes: string[];
  epochs: number;
  imgsz: number;
  validated_on: string;
  precision: number;
  recall: number;
  map50: number;
  map50_95: number;
  per_class: Record<string, { precision: number; recall: number; map50: number; map50_95: number }>;
  trained_at: string;
}

export type NodeName =
  | "intake"
  | "vision"
  | "context"
  | "gate1"
  | "hazard"
  | "exposure"
  | "medical"
  | "gate2"
  | "counterfactual"
  | "planner"
  | "gate3"
  | "communications";

export type NodeStatus = "waiting" | "running" | "done" | "failed";

export interface ReportIn {
  text: string;
  lang: string;
  lat: number | null;
  lon: number | null;
  photo_id?: string | null;
}

export interface ReferenceIncident {
  id: string;
  title: { en: string; ar: string };
  date: string;
  class: string;
  location: { lat: number; lon: number; description?: { en: string; ar: string } };
}

export interface Health {
  status: string;
  version: string;
  twin: { id: string; built_at: string; status: string };
  models: { configured: boolean; mode: string };
}

/** A failed API call: `status` drives the friendly, translated message shown to the user. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
  }
}

/** HTTP status of a failed call; 0 when the server could not be reached at all. */
export const errorStatus = (err: unknown): number => (err instanceof ApiError ? err.status : 0);

/**
 * The translated message for a failed call. `special` maps a status to its own copy
 * (e.g. 503 → "model offline"); otherwise 429 reads as busy, an unreachable server as
 * offline, and everything else as a plain retry hint.
 */
export function friendlyError(
  err: unknown,
  copy: { busy: string; failed: string; offline: string },
  special: Record<number, string> = {},
): string {
  const status = errorStatus(err);
  if (special[status]) return special[status];
  if (status === 429) return copy.busy;
  if (status === 0 && err instanceof TypeError) return copy.offline;
  return copy.failed;
}

function deadline(signal?: AbortSignal, ms = 15000) {
  const timer = AbortSignal.timeout(ms);
  return signal ? AbortSignal.any([timer, signal]) : timer;
}

async function json<T>(resp: Response): Promise<T> {
  if (!resp.ok) {
    let detail = `${resp.status}`;
    try {
      const body = (await resp.json()) as { detail?: unknown };
      if (typeof body.detail === "string") detail = body.detail;
    } catch {
      /* body was not JSON */
    }
    throw new ApiError(resp.status, detail);
  }
  return (await resp.json()) as T;
}

export const getHealth = (): Promise<Health> =>
  fetch("/api/v1/health", { signal: AbortSignal.timeout(8000) }).then(json<Health>);

export const getReferenceIncidents = (signal?: AbortSignal): Promise<ReferenceIncident[]> =>
  fetch("/api/v1/reference-incidents", { signal: deadline(signal, 12000) }).then(json<ReferenceIncident[]>);

export const getReferenceIncident = (id: string, signal?: AbortSignal): Promise<Record<string, unknown>> =>
  fetch(`/api/v1/reference-incidents/${encodeURIComponent(id)}`, { signal: deadline(signal, 12000) }).then(
    json<Record<string, unknown>>,
  );

export async function startIncident(body: {
  reports: ReportIn[];
  mode: "live" | "replay";
  reference_time?: string;
}): Promise<string> {
  const resp = await fetch("/api/v1/incidents", {
    signal: deadline(undefined, 60000),
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return (await json<{ id: string }>(resp)).id;
}

export async function uploadPhoto(file: File): Promise<PhotoUpload> {
  const resp = await fetch("/api/v1/photos", {
    signal: deadline(undefined, 60000),
    method: "POST",
    headers: { "content-type": file.type },
    body: file,
  });
  return json<PhotoUpload>(resp);
}

export interface VoiceTranscript {
  transcript: string;
  language: string;
  model: string;
}

/** Send a 16 kHz mono WAV recording; returns the verbatim transcript. */
export async function transcribeVoice(wav: Blob): Promise<VoiceTranscript> {
  const resp = await fetch("/api/v1/voice", {
    signal: deadline(undefined, 60000),
    method: "POST",
    headers: { "content-type": "audio/wav" },
    body: wav,
  });
  return json<VoiceTranscript>(resp);
}

export const getVisionModel = (): Promise<{ available: boolean; card: VisionCard | null }> =>
  fetch("/api/v1/vision", { signal: deadline() }).then(json<{ available: boolean; card: VisionCard | null }>);

export async function getWhatIfScenarios(
  runId: string,
  signal?: AbortSignal,
): Promise<{
  baseline: CounterfactualPlan;
  stress: Stress[];
  scenarios: CounterfactualPlan[];
}> {
  const resp = await fetch(`/api/v1/incidents/${runId}/what-if`, { signal: deadline(signal) });
  return json(resp);
}

export async function generateIapPdf(runId: string, lang: string): Promise<Blob> {
  const resp = await fetch(`/api/v1/incidents/${runId}/iap.pdf?lang=${encodeURIComponent(lang)}`, {
    signal: deadline(undefined, 45000),
  });
  if (!resp.ok) throw new ApiError(resp.status, "PDF generation failed");
  return resp.blob();
}

export interface ChatMessage {
  model?: boolean;
  role: "user" | "assistant";
  content: string;
  lang?: string;
  sources?: string[];
  what_if_triggered?: boolean;
  guardian_blocked?: string[];
}

/**
 * Resolves once the run has finished its analysis (done, blocked or failed), so a question
 * asked meanwhile is answered from the finished plan rather than from an empty one.
 */
export async function waitForRun(
  runId: string,
  onPending?: () => void,
  everyMs = 1000,
  limitMs = 180_000,
  signal?: AbortSignal,
): Promise<string> {
  const until = Date.now() + limitMs;
  for (let first = true; ; first = false) {
    const run = await json<{ status: string }>(
      await fetch(`/api/v1/incidents/${runId}`, { signal: deadline(signal) }),
    );
    if (run.status === "done" || run.status === "blocked" || run.status === "failed") return run.status;
    if (Date.now() > until) return run.status;
    if (first) onPending?.();
    await new Promise((resolve) => setTimeout(resolve, everyMs));
  }
}

export async function sendChatMessage(
  runId: string,
  messages: ChatMessage[],
  lang: string = "ar",
  signal?: AbortSignal,
): Promise<{
  response: string;
  sources: string[];
  what_if_triggered: boolean;
  model?: boolean;
  note?: string;
  guardian_blocked?: string[];
}> {
  const resp = await fetch(`/api/v1/incidents/${runId}/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    signal: deadline(signal, 90000),
    body: JSON.stringify({ messages: messages.slice(-12), lang }),
  });
  return json(resp);
}

export async function getAgentTrace(
  runId: string,
  signal?: AbortSignal,
): Promise<{
  nodes: {
    name: string;
    start: number;
    end: number;
    status: string;
    ledger_ids: string[];
    verdicts: Verdict[];
  }[];
  ledger_entries: {
    id: string;
    type: string;
    producer: string;
    timestamp: string;
    payload: Record<string, unknown>;
  }[];
}> {
  const resp = await fetch(`/api/v1/incidents/${runId}/trace`, { signal: deadline(signal) });
  return json(resp);
}

const EMPTY: RunState = { verdicts: [], unresolved: [] };

/** Follows one run's event stream and rebuilds its state from node updates. */
export function useRun(runId: string | null) {
  const [state, setState] = useState<RunState>(EMPTY);
  const [nodes, setNodes] = useState<Partial<Record<NodeName, NodeStatus>>>({});
  const [phase, setPhase] = useState<"idle" | "running" | "done" | "blocked" | "failed">(
    runId ? "running" : "idle",
  );
  // A new run starts from a clean slate, reset while rendering rather than in the effect.
  const [shownRun, setShownRun] = useState(runId);
  if (shownRun !== runId) {
    setShownRun(runId);
    setState(EMPTY);
    setNodes({});
    setPhase(runId ? "running" : "idle");
  }

  useEffect(() => {
    if (!runId) return;
    const es = new EventSource(`/api/v1/incidents/${runId}/events`);
    let active = true,
      seq = 0;
    const node = (status: NodeStatus) => (ev: MessageEvent<string>) => {
      const next = Number(ev.lastEventId);
      if (!active || (next && next <= seq)) return;
      seq = next || seq;
      const data = JSON.parse(ev.data) as { node: NodeName; update?: Partial<RunState> };
      const name = data.node === ("intake_retry" as NodeName) ? "intake" : data.node;
      setNodes((n) => ({ ...n, [name]: status }));
      const update = data.update;
      if (update) {
        setState((s) => ({
          ...s,
          ...update,
          verdicts: [...s.verdicts, ...(update.verdicts ?? [])],
          unresolved: [...s.unresolved, ...(update.unresolved ?? [])],
        }));
      }
    };
    es.addEventListener("node.started", node("running"));
    es.addEventListener("node.finished", node("done"));
    es.addEventListener("node.failed", node("failed"));
    es.addEventListener("run.finished", (ev: MessageEvent<string>) => {
      const data = JSON.parse(ev.data) as { status: "done" | "blocked" };
      if (active) setPhase(data.status);
      es.close();
    });
    es.addEventListener("run.failed", () => {
      if (active) setPhase("failed");
      es.close();
    });
    es.onerror = () => {
      if (active && es.readyState === EventSource.CLOSED) setPhase("failed");
    };
    return () => {
      active = false;
      es.close();
    };
  }, [runId]);

  return { state, nodes, phase };
}

export type Decision = "approve" | "edit" | "reject";

export interface DecisionRecord {
  revision: number;
  decision: Decision;
  note: string;
  ledger_id: string;
  timestamp: string;
}

/** Records the commander's decision on the plan in the run's ledger. */
export async function postDecision(
  runId: string,
  body: { revision: number; decision: Decision; note?: string },
): Promise<DecisionRecord> {
  const resp = await fetch(`/api/v1/incidents/${runId}/decision`, {
    signal: AbortSignal.timeout(12000),
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await json<DecisionRecord>(resp);
  if (
    result.revision !== body.revision + 1 ||
    result.decision !== body.decision ||
    result.note !== body.note ||
    typeof result.ledger_id !== "string" ||
    !Number.isFinite(Date.parse(result.timestamp))
  )
    throw new Error("Invalid saved review");
  return result;
}

export interface CityHospital {
  id: string;
  name: string;
  lat: number;
  lon: number;
  distance_m: number;
  burn_capable: boolean;
}

export interface CoveredArea {
  twin_id: string;
  label_en: string;
  label_ar: string;
}

export interface CityProfile {
  lat: number;
  lon: number;
  /** twin: inside a built twin; openstreetmap: live OSM figures; none: OSM unreachable. */
  source: "twin" | "openstreetmap" | "none";
  covered: boolean;
  twin_id: string | null;
  radius_m: number;
  road_segments: number;
  /** Null where there is no population layer (outside the built twins). */
  residents: number | null;
  hospital_radius_m: number | null;
  hospital_count: number;
  hospitals: CityHospital[];
  covered_areas: CoveredArea[];
}

/** What is known about the area around one point: from a built twin, or live from OpenStreetMap. */
export const getCity = (lat: number, lon: number, signal?: AbortSignal): Promise<CityProfile> =>
  fetch("/api/v1/city", {
    signal: deadline(signal),
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lat, lon }),
  }).then(json<CityProfile>);

export type RoadKind = "motorway" | "trunk" | "primary" | "secondary" | "tertiary";

export interface StreetLine {
  kind: RoadKind;
  bridge: boolean;
  name: string | null;
  name_ar: string | null;
  /** Metres east and north of the requested point: x0, y0, x1, y1, ... */
  xy: number[];
}

export interface StreetMap {
  twin_id: string | null;
  radius_m: number;
  truncated: boolean;
  streets: StreetLine[];
  attribution: string;
}

/** Street lines from the twin installed on this server. No tile provider is asked. */
export const getStreets = (point: LatLon, radius_m: number, signal?: AbortSignal): Promise<StreetMap> =>
  fetch("/api/v1/streets", {
    signal: deadline(signal),
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...point, radius_m }),
  }).then(json<StreetMap>);

export interface EvaluationCase {
  incident_id: string;
  incident_title: string;
  success: boolean;
  total_latency_s: number;
  gates_reached: string[];
  gate_statuses: Record<string, string>;
  hazard_zones: string[];
  casualties_planned: number;
  hospitals_used: number;
  communications_generated: boolean;
  languages_generated: string[];
  errors: string[];
  unresolved_items: number;
  ledger_entries: number;
  expected_class: string;
  classified_class: string | null;
}

export interface EvaluationRun {
  timestamp: string;
  summary: {
    all_success: boolean;
    avg_latency_s: number;
    all_gates_pass: boolean;
    classification_correct: number;
    classification_total: number;
    classification_accuracy: number;
    total_unresolved_items: number;
  };
  results: EvaluationCase[];
}

/** The latest offline evaluation over the reference incidents, or null if none has been run. */
export async function getEvaluation(): Promise<EvaluationRun | null> {
  const resp = await fetch("/api/v1/evaluation", { signal: deadline() });
  if (resp.status === 404) return null;
  return json(resp);
}
