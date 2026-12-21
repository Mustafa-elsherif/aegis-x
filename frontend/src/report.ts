import type { Lang } from "./i18n";
import type { Translate, Word } from "./words";

export type Entrance = "E" | "W" | "?";
export type Road = "closed" | "open" | "?";
export type EventType = "smoke" | "fire" | "injury" | "other" | "?";
export type Source = "seen" | "heard" | "relayed" | "?";
export type Draft = {
  log?: Partial<Record<Word, { version: number; received: string }>>;
  revision: number;
  received: string;
  text: string;
  landmark: string;
  observation: EventType;
  entrance: Entrance;
  crossing: Road;
  remote: boolean;
  source: Source;
  date: string;
  time: string;
  second?: { answer: Entrance; lang: Lang; source: Source; wording: string; at: string };
  level: "above" | "below" | "?";
  direction: string;
  image?: ("smoke" | "fire")[];
  injuries: string;
  coordinates?: { lat: number; lon: number; accuracy?: number };
};
export const empty = (): Draft => ({
  revision: 0,
  received: "",
  text: "",
  landmark: "",
  observation: "?",
  entrance: "?",
  crossing: "?",
  level: "?",
  direction: "",
  remote: false,
  source: "?",
  date: "",
  time: "",
  injuries: "",
});
export type Edit = (patch: Partial<Draft>) => void;
export function disputed(d: Draft) {
  return !!(d.second && d.second.answer !== "?" && d.entrance !== "?" && d.entrance !== d.second.answer);
}
export function locationOf(d: Draft): Entrance {
  return disputed(d) ? "?" : d.entrance === "?" ? (d.second?.answer ?? "?") : d.entrance;
}
export function facts(d: Draft, t: Translate) {
  const point = d.coordinates;
  const location = [
    d.landmark.trim(),
    d.level === "?" ? "" : t(d.level),
    d.remote && d.direction.trim() ? t("direction") + " · " + d.direction.trim() : "",
    disputed(d) ? t("conflict") : t(locationOf(d)),
    point && !disputed(d) ? [point.lat, point.lon].join(", ") : "",
    d.remote ? t("remote") : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const event = [d.observation !== "?" ? t(d.observation) : "", d.text.trim()].filter(Boolean).join(" · ");
  return {
    place: location,
    event: event || t("?"),
    source: t(d.source),
    injuries: d.injuries.trim() || t("?"),
    time: [d.date, d.time].filter(Boolean).join(" ") || t("?"),
    crossing: t(d.crossing),
    ...(d.image ? { photoResult: d.image.map(t).join(", ") || t("?") } : {}),
    ...(d.second ? { second: t(d.second.answer) + " · " + t(d.second.source) } : {}),
  } as Partial<Record<Word, string>>;
}
/** Language-independent material fields only. Never send this map to the API. */
export function values(d: Draft): Partial<Record<Word, unknown>> {
  return {
    place: [
      d.landmark.trim(),
      d.level,
      d.remote,
      d.remote ? d.direction.trim() : "",
      locationOf(d),
      disputed(d),
      d.coordinates ?? null,
    ],
    event: [d.observation, d.text.trim()],
    source: d.source,
    injuries: d.injuries.trim(),
    time: [d.date, d.time],
    crossing: d.crossing,
    photoResult: d.image,
    second: d.second && [d.second.answer, d.second.source, d.second.wording],
  };
}
export function changed(a: Draft, b: Draft, k: Word) {
  return JSON.stringify(values(a)[k]) !== JSON.stringify(values(b)[k]);
}
export function amend(d: Draft, patch: Partial<Draft>): Draft {
  const received = new Date().toISOString(),
    version = d.revision + 1;
  const next = { ...d, ...patch, revision: version, received, log: { ...d.log } };
  for (const k of Object.keys(values(next)) as Word[]) {
    if (changed(d, next, k)) next.log[k] = { version, received };
  }
  return next;
}
export function redacted(d: Draft) {
  const known: Partial<Record<Word, boolean>> = {
    place: !disputed(d) && !!(d.coordinates || d.landmark.trim() || locationOf(d) !== "?"),
    event: d.observation !== "?" || !!d.text.trim(),
    source: d.source !== "?",
    injuries: !!d.injuries.trim(),
    time: !!d.time,
    crossing: d.crossing !== "?",
    photoResult: !!d.image?.length,
    second: !!d.second && d.second.answer !== "?",
  };
  const claims: Record<string, unknown> = {};
  for (const k of Object.keys(d.log ?? {}) as Word[]) {
    const stamp = d.log![k]!;
    const person = k === "second" || k === "photoResult";
    const source = k === "second" ? (d.second?.source ?? "?") : k === "photoResult" ? "vision" : d.source;
    // A time without a date is kept as local text. Do not silently infer a day.
    const version = person
      ? stamp.version
      : Math.max(stamp.version, d.log?.source?.version ?? 0, d.log?.time?.version ?? 0);
    const observed = !person && d.date && d.time ? new Date(d.date + "T" + d.time) : undefined;
    claims[k] = {
      ...stamp,
      version,
      source,
      known: known[k],
      observed: observed && Number.isFinite(+observed) ? observed.toISOString() : undefined,
    };
  }
  return { revision: d.revision, claims, pin: !!d.coordinates, disputed: disputed(d) };
}
export type Row = {
  entrance: Entrance;
  crossing: Road;
  first: string[];
  paths: Record<string, { metres: number | null; nodes: string[] }>;
};
export type Outcome = {
  scenarios: Row[];
  stable: string | null;
  question: "entrance" | "crossing" | null;
  separated: Record<string, number>;
};
export type Review = {
  revision: number;
  dispute: boolean;
  target: Entrance;
  baseline: Outcome;
  alternative: Outcome | null;
  edges: [string, string, number][];
  ledger: { id: string; at: string; producer: string; payload: { depends_on?: string[] } }[];
};
export type Trace = {
  kind: string;
  nodes: { name: string; seconds: number }[];
  verdicts: { gate: string; status: string; reasons: string[] }[];
  ledger: { id: string; kind: string; producer: string; at: string }[];
};
export const payload = (d: Draft, alternative?: Road) => ({
  revision: d.revision,
  entrance: d.entrance,
  second: d.second?.answer ?? "?",
  crossing: d.crossing,
  observation: d.observation,
  alternative,
});
export async function post<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch("/api/v1/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: signal ?? AbortSignal.timeout(18000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}
export const egypt = {
  version: "EG-2026-12-20",
  reviewed: "2026-12-20",
  services: [
    ["police", "122", "https://www.moi.gov.eg/home/EmergancyNumber"],
    ["ambulance", "123", "https://eao.gov.eg/media-center-news-details/153"],
    ["fireService", "180", "https://www.moi.gov.eg/home/EmergancyNumber"],
  ],
} as const;

/** Narrow, affirmative corrections only. All other words stay in the proposed transcript. */
export function bridgeCorrection(text: string): Draft["level"] | undefined {
  const words = text
    .trim()
    .toLowerCase()
    .replace(/[.،,!?؟]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (
    /^(قصدي |أقصد )?تحت (الكوبري|الكبرى|الجسر)( مش فوقه)?$/.test(words) ||
    /^(sous le pont|unter der brücke|sotto il ponte)$/.test(words) ||
    /^(i mean )?under the bridge( not (on|above) it)?$/.test(words)
  )
    return "below";
  if (
    /^(قصدي |أقصد )?فوق (الكوبري|الكبرى|الجسر)( مش تحته)?$/.test(words) ||
    /^(sur le pont|auf der brücke|sul ponte)$/.test(words) ||
    /^(i mean )?on the bridge( not under it)?$/.test(words)
  )
    return "above";
}
