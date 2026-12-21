import type { DecisionRecord } from "./api";

type Counts = Record<"hospital" | "fire_station" | "police" | "ambulance_station", number>;
export type Coverage = {
  loading: boolean;
  partial: boolean;
  vision_installed: boolean;
  provider_configured: boolean;
  dispatch: false;
  snapshots: { id: string; built: string; counts: Counts }[];
};
async function read(path: string, signal: AbortSignal) {
  const res = await fetch("/api/v1/" + path, {
    cache: "no-store",
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
  });
  if (!res.ok) throw Error(String(res.status));
  return res.json();
}
export async function getCoverage(signal: AbortSignal): Promise<Coverage> {
  const data: Coverage = await read("capabilities", signal);
  if (
    !data ||
    data.dispatch !== false ||
    [data.loading, data.partial, data.provider_configured, data.vision_installed].some(
      (x) => typeof x !== "boolean",
    ) ||
    !Array.isArray(data.snapshots) ||
    !data.snapshots.every(
      (x) =>
        typeof x.id === "string" &&
        typeof x.built === "string" &&
        Number.isFinite(Date.parse(x.built)) &&
        (["hospital", "fire_station", "ambulance_station", "police"] as const).every(
          (k) => Number.isInteger(x.counts[k]) && x.counts[k] >= 0,
        ),
    )
  )
    throw Error("Invalid capabilities");
  return data;
}
export async function decisions(id: string, signal: AbortSignal): Promise<DecisionRecord[]> {
  const rows: DecisionRecord[] = await read("incidents/" + encodeURIComponent(id) + "/decisions", signal);
  if (
    !Array.isArray(rows) ||
    !rows.every(
      (r, i) =>
        Number.isSafeInteger(r.revision) &&
        r.revision > 0 &&
        (!i || rows[i - 1].revision === r.revision + 1) &&
        typeof r.note === "string" &&
        r.note.startsWith("plan:") &&
        typeof r.ledger_id === "string" &&
        ["approve", "reject", "edit"].includes(r.decision) &&
        Number.isFinite(Date.parse(r.timestamp)),
    )
  )
    throw Error("Invalid review");
  return rows;
}
