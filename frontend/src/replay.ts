import { getReferenceIncident, getReferenceIncidents, startIncident } from "./api";
import type { Lang } from "./i18n";

export interface Timeline {
  time: string;
  fact: Record<string, string>;
}

/**
 * Turns a local Cairo date and clock time into a UTC ISO timestamp. Timeline entries that
 * carry only a part of the day ("day 0 afternoon") start at local noon.
 */
export function cairoIso(date: string, clock: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(clock.trim());
  const time = match ? `${match[1].padStart(2, "0")}:${match[2]}` : "12:00";
  const probe = new Date(`${date}T${time}:00Z`);
  const offset =
    new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", timeZoneName: "longOffset" })
      .formatToParts(probe)
      .find((p) => p.type === "timeZoneName")
      ?.value.replace("GMT", "") || "+00:00";
  return new Date(`${date}T${time}:00${offset}`).toISOString();
}

/** Starts a replay of a reference incident from its first recorded report and returns the run id. */
export async function startReferenceReplay(id: string, lang: Lang): Promise<string> {
  const [list, full] = await Promise.all([getReferenceIncidents(), getReferenceIncident(id)]);
  const ref = list.find((r) => r.id === id);
  if (!ref) throw new Error(`Unknown reference incident ${id}`);
  const first = (full.timeline as Timeline[])[0];
  const text = first.fact[lang] || first.fact.en;
  return startIncident({
    reports: [{ text, lang, lat: ref.location.lat, lon: ref.location.lon }],
    mode: "replay",
    reference_time: cairoIso(ref.date, first.time),
  });
}
