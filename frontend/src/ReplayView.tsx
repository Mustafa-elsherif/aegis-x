import { useEffect, useRef, useState } from "react";
import { getReferenceIncident } from "./api";
import { type Lang, STRINGS, formatNumber, localDigits } from "./i18n";
import { IconBack, IconClose, IconForward, IconPause, IconPlay, IconSkipBack, IconSkipForward } from "./icons";

interface TimelineEntry {
  time: string;
  fact: Record<string, string>;
  source_url: string;
  confidence: string;
  note?: string;
}

interface IncidentRecord {
  title: Record<string, string>;
  date: string;
  location: { lat: number; lon: number };
  timeline: TimelineEntry[];
}

interface ReplayViewProps {
  incidentId: string;
  lang: Lang;
  onClose: () => void;
  onReplayAtTime?: (
    time: string,
    factText: string,
    referenceTime: string,
    location: { lat: number; lon: number },
  ) => void;
}

const LOCALES: Record<Lang, string> = {
  ar: "ar-EG",
  en: "en-GB",
  fr: "fr-FR",
  de: "de-DE",
  it: "it-IT",
};

const CLOCK = /^(\d{1,2}):(\d{2})$/;
const RELATIVE = /^day (\d+)(?: (.+))?$/;
const STEP_MS = 2500;

type DayPart = keyof (typeof STRINGS)["en"]["replayDayParts"];

function pad(value: number, lang: Lang): string {
  return new Intl.NumberFormat(LOCALES[lang], {
    minimumIntegerDigits: 2,
    useGrouping: false,
  }).format(value);
}

/** Day 1 is the incident date, day 0 the day before. */
function dayDate(date: string, day: number, lang: Lang): string {
  const base = new Date(`${date}T12:00:00Z`);
  base.setUTCDate(base.getUTCDate() + day - 1);
  return new Intl.DateTimeFormat(LOCALES[lang], {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(base);
}

function timeLabel(time: string, date: string, lang: Lang): string {
  const t = STRINGS[lang];
  const clock = CLOCK.exec(time);
  if (clock) return `${pad(Number(clock[1]), lang)}:${pad(Number(clock[2]), lang)}`;
  const relative = RELATIVE.exec(time);
  if (relative) {
    const day = dayDate(date, Number(relative[1]), lang);
    const part = relative[2] as DayPart | undefined;
    if (!part) return day;
    return `${day}${lang === "ar" ? "، " : ", "}${t.replayDayParts[part] ?? part}`;
  }
  return time;
}

export function ReplayView({ incidentId, lang, onClose, onReplayAtTime }: ReplayViewProps) {
  const t = STRINGS[lang];
  const [incident, setIncident] = useState<IncidentRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    let cancelled = false;
    getReferenceIncident(incidentId)
      .then((data) => {
        if (cancelled) return;
        setIncident(data as unknown as IncidentRecord);
        setIndex(0);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [incidentId]);

  const timeline = incident?.timeline ?? [];
  const count = timeline.length;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setIndex((current) => {
        if (current >= count - 1) {
          setPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, STEP_MS);
    return () => window.clearInterval(timer);
  }, [playing, count]);

  useEffect(() => {
    const item = listRef.current?.children[index] as HTMLElement | undefined;
    item?.scrollIntoView({ block: "nearest" });
  }, [index]);

  if (error) {
    return (
      <div className="replay-view">
        <p className="replay-error" role="alert">{t.error}</p>
      </div>
    );
  }

  if (!incident) {
    return (
      <div className="replay-view">
        <p className="replay-loading" role="status">{t.loading}</p>
      </div>
    );
  }

  const current = timeline[index];
  const factOf = (entry: TimelineEntry) => entry.fact[lang] ?? entry.fact.en ?? "";
  const shownFact = (entry: TimelineEntry) => localDigits(factOf(entry), lang);
  const confidenceLabel = (value: string) =>
    value === "official"
      ? t.confidenceOfficial
      : value === "press"
        ? t.confidencePress
        : t.confidenceConflicting;
  const clock = current ? CLOCK.exec(current.time) : null;

  const replayFromHere = () => {
    if (!current || !clock || !onReplayAtTime) return;
    const referenceTime = `${incident.date}T${pad(Number(clock[1]), "en")}:${clock[2]}:00`;
    // Everything known up to this moment, so the console starts from the same picture.
    const known = timeline.slice(0, index + 1).map(factOf).join(" ");
    onReplayAtTime(current.time, known, referenceTime, incident.location);
  };

  const go = (next: number) => {
    setPlaying(false);
    setIndex(Math.max(0, Math.min(count - 1, next)));
  };

  return (
    <div className="replay-view">
      <header className="replay-header">
        <div>
          <p className="replay-eyebrow">{t.replayTitle}</p>
          <h2>{incident.title[lang] ?? incident.title.en}</h2>
        </div>
        <button type="button" className="replay-close" onClick={onClose} aria-label={t.close} title={t.close}>
          <IconClose />
        </button>
      </header>

      {count === 0 ? (
        <p className="replay-empty">{t.noTimelineData}</p>
      ) : (
        <div className="replay-body">
          <ol className="replay-timeline" ref={listRef} aria-label={t.timelineLabel}>
            {timeline.map((entry, i) => (
              <li
                key={`${entry.time}-${i}`}
                className={`timeline-entry${i === index ? " is-current" : ""}${i < index ? " is-past" : ""}`}
                aria-current={i === index ? "step" : undefined}
              >
                <button type="button" className="timeline-select" onClick={() => go(i)}>
                  <span className="timeline-time" dir="auto">{timeLabel(entry.time, incident.date, lang)}</span>
                  <span className={`timeline-confidence timeline-confidence--${entry.confidence}`}>
                    {confidenceLabel(entry.confidence)}
                  </span>
                  <span className="timeline-text">{shownFact(entry)}</span>
                  {entry.note && <span className="timeline-note">{localDigits(entry.note, lang)}</span>}
                </button>
              </li>
            ))}
          </ol>

          <aside className="replay-side" aria-label={t.currentEntry}>
            <div className="replay-progress" dir="ltr">
              <div
                className="replay-bar"
                role="progressbar"
                aria-label={t.timelineLabel}
                aria-valuemin={1}
                aria-valuemax={count}
                aria-valuenow={index + 1}
              >
                <div style={{ width: `${((index + 1) / count) * 100}%` }} />
              </div>
              <span className="replay-count">
                {formatNumber(index + 1, lang)} / {formatNumber(count, lang)}
              </span>
            </div>

            <div className="replay-controls" dir="ltr" role="group" aria-label={t.timelineLabel}>
              <button type="button" onClick={() => go(0)} disabled={index === 0} aria-label={t.first} title={t.first}>
                <IconSkipBack />
              </button>
              <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label={t.previous} title={t.previous}>
                <IconBack />
              </button>
              <button
                type="button"
                className="replay-play"
                aria-label={playing ? t.pause : t.play}
                title={playing ? t.pause : t.play}
                onClick={() => {
                  if (index >= count - 1) setIndex(0);
                  setPlaying((p) => !p);
                }}
              >
                {playing ? <IconPause /> : <IconPlay />}
              </button>
              <button type="button" onClick={() => go(index + 1)} disabled={index >= count - 1} aria-label={t.next} title={t.next}>
                <IconForward />
              </button>
              <button type="button" onClick={() => go(count - 1)} disabled={index >= count - 1} aria-label={t.last} title={t.last}>
                <IconSkipForward />
              </button>
            </div>

            {current && (
              <>
                <div className="replay-current" aria-hidden="true">
                  <strong>{timeLabel(current.time, incident.date, lang)}</strong>
                  <p>{shownFact(current)}</p>
                </div>
                <p className="replay-source-line">
                  <span>{t.source}</span>{" "}
                  <a className="replay-source" href={current.source_url} target="_blank" rel="noreferrer" dir="ltr">
                    {new URL(current.source_url).hostname.replace(/^www\./, "")}
                  </a>
                </p>

                {onReplayAtTime && (
                  <>
                    <button type="button" className="replay-run" onClick={replayFromHere} disabled={!clock}>
                      {t.replayFromHere}
                    </button>
                    {!clock && <p className="replay-hint">{t.replayNoClock}</p>}
                  </>
                )}
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
