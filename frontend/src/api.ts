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
  verdicts: Verdict[];
  unresolved: string[];
}

export type NodeName =
  | "intake"
  | "vision"
  | "context"
  | "gate1"
  | "hazard"
  | "exposure"
  | "medical"
  | "gate2";

export type NodeStatus = "waiting" | "running" | "done" | "failed";

export interface ReportIn {
  text: string;
  lang: string;
  lat: number | null;
  lon: number | null;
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

async function json<T>(resp: Response): Promise<T> {
  if (!resp.ok) {
    let detail = `${resp.status}`;
    try {
      const body = (await resp.json()) as { detail?: unknown };
      if (typeof body.detail === "string") detail = body.detail;
    } catch {
      /* body was not JSON */
    }
    throw new Error(detail);
  }
  return (await resp.json()) as T;
}

export const getHealth = (): Promise<Health> => fetch("/api/v1/health").then(json<Health>);

export const getReferenceIncidents = (): Promise<ReferenceIncident[]> =>
  fetch("/api/v1/reference-incidents").then(json<ReferenceIncident[]>);

export const getReferenceIncident = (id: string): Promise<Record<string, unknown>> =>
  fetch(`/api/v1/reference-incidents/${encodeURIComponent(id)}`).then(
    json<Record<string, unknown>>,
  );

export async function startIncident(body: {
  reports: ReportIn[];
  mode: "live" | "replay";
  reference_time?: string;
}): Promise<string> {
  const resp = await fetch("/api/v1/incidents", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return (await json<{ id: string }>(resp)).id;
}

const EMPTY: RunState = { verdicts: [], unresolved: [] };

/** Follows one run's event stream and rebuilds its state from node updates. */
export function useRun(runId: string | null) {
  const [state, setState] = useState<RunState>(EMPTY);
  const [nodes, setNodes] = useState<Partial<Record<NodeName, NodeStatus>>>({});
  const [phase, setPhase] = useState<"idle" | "running" | "done" | "blocked" | "failed">("idle");

  useEffect(() => {
    setState(EMPTY);
    setNodes({});
    if (!runId) {
      setPhase("idle");
      return;
    }
    setPhase("running");
    const es = new EventSource(`/api/v1/incidents/${runId}/events`);
    const node = (status: NodeStatus) => (ev: MessageEvent<string>) => {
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
      setPhase(data.status);
      es.close();
    });
    es.addEventListener("run.failed", () => {
      setPhase("failed");
      es.close();
    });
    return () => es.close();
  }, [runId]);

  return { state, nodes, phase };
}
