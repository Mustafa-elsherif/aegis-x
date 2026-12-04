import { useEffect, useState } from "react";
import { getReferenceIncident } from "./api";
import { type Lang, STRINGS } from "./i18n";

interface TimelineEntry {
  time: string;
  fact: Record<string, string>;
  source_url: string;
  confidence: string;
  note?: string;
}

interface ReplayViewProps {
  incidentId: string;
  lang: Lang;
  onClose: () => void;
  onReplayAtTime: (time: string, factText: string, referenceTime: string) => void;
}

export function ReplayView({ incidentId, lang, onClose, onReplayAtTime }: ReplayViewProps) {
  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const t = STRINGS[lang];

  useEffect(() => {
    const loadTimeline = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getReferenceIncident(incidentId);
        setTimeline((data.timeline as TimelineEntry[]) || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    };
    loadTimeline();
  }, [incidentId]);

  useEffect(() => {
    if (!autoPlay || currentIndex >= timeline.length - 1) return;
    const timer = setTimeout(() => {
      setCurrentIndex((i) => i + 1);
    }, 2000);
    return () => clearTimeout(timer);
  }, [autoPlay, currentIndex, timeline.length]);

  const currentEntry = timeline[currentIndex];
  const isRtl = lang === "ar";

  const formatTime = (timeStr: string) => {
    if (timeStr.includes(":")) return timeStr;
    return timeStr;
  };

  const getEntryText = (entry: TimelineEntry) => {
    return entry.fact[lang as keyof typeof entry.fact] || entry.fact.en || "";
  };

  const getConfidenceLabel = (conf: string) => {
    const labels: Record<string, string> = {
      official: t.confidenceOfficial || "Official",
      press: t.confidencePress || "Press",
      conflicting: t.confidenceConflicting || "Conflicting",
    };
    return labels[conf] || conf;
  };

  const getConfidenceClass = (conf: string) => {
    if (conf === "official") return "confidence-official";
    if (conf === "press") return "confidence-press";
    return "confidence-conflicting";
  };

  const handleReplayFromHere = () => {
    if (!currentEntry) return;
    // Build reference time from incident date + entry time
    const datePart = incidentId.includes("warraq") ? "2026-11-26" :
                     incidentId.includes("aqaba") ? "2022-06-27" :
                     incidentId.includes("majiya") ? "2024-10-15" :
                     incidentId.includes("ramses") ? "2019-02-27" :
                     incidentId.includes("tleil") ? "2021-08-15" : "";
    const referenceTime = `${datePart}T${currentEntry.time}:00`;
    onReplayAtTime(currentEntry.time, getEntryText(currentEntry), referenceTime);
  };

  if (loading) {
    return (
      <div className="replay-view">
        <div className="replay-header">
          <h2>{t.replayTitle}</h2>
          <button className="replay-close" onClick={onClose} aria-label={t.close}>{t.close}</button>
        </div>
        <div className="replay-loading">{t.loading}</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="replay-view">
        <div className="replay-header">
          <h2>{t.replayTitle}</h2>
          <button className="replay-close" onClick={onClose} aria-label={t.close}>{t.close}</button>
        </div>
        <div className="replay-error">{t.error}: {error}</div>
      </div>
    );
  }

  return (
    <div className="replay-view">
      <div className="replay-header">
        <h2>{t.replayTitle}</h2>
        <button className="replay-close" onClick={onClose} aria-label={t.close}>{t.close}</button>
      </div>

      <div className="replay-timeline" role="list" aria-label={t.timelineLabel}>
        {timeline.map((entry, index) => {
          const isCurrent = index === currentIndex;
          const isPast = index < currentIndex;
          const text = getEntryText(entry);
          return (
            <div
              key={`${entry.time}-${index}`}
              className={`timeline-entry ${isCurrent ? "current" : ""} ${isPast ? "past" : ""}`}
              role="listitem"
              onClick={() => setCurrentIndex(index)}
            >
              <div className="timeline-marker">
                <span className={`timeline-dot ${isCurrent ? "active" : ""} ${isPast ? "completed" : ""}`} />
                <span className="timeline-line" />
              </div>
              <div className="timeline-content">
                <div className="timeline-time-row">
                  <time className="timeline-time">{formatTime(entry.time)}</time>
                  <span className={`timeline-confidence ${getConfidenceClass(entry.confidence)}`}>
                    {getConfidenceLabel(entry.confidence)}
                  </span>
                </div>
                <p className="timeline-text" dir={isRtl ? "rtl" : "ltr"}>
                  {text}
                </p>
                {entry.note && (
                  <p className="timeline-note" dir={isRtl ? "rtl" : "ltr"}>
                    <em>{entry.note}</em>
                  </p>
                )}
                <a
                  className="timeline-source"
                  href={entry.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t.source}: {entry.source_url}
                </a>
              </div>
            </div>
          );
        })}
        {timeline.length === 0 && (
          <div className="timeline-empty">{t.noTimelineData}</div>
        )}
      </div>

      <div className="replay-controls">
        <div className="replay-progress">
          <span>{currentIndex + 1} / {timeline.length}</span>
          <div className="replay-progress-bar">
            <div
              className="replay-progress-fill"
              style={{ width: timeline.length > 0 ? `${((currentIndex + 1) / timeline.length) * 100}%` : "0%" }}
            />
          </div>
        </div>

        <div className="replay-buttons">
          <button
            className="replay-btn"
            onClick={() => setCurrentIndex(0)}
            disabled={currentIndex === 0}
            aria-label={t.first}
          >
            ⏮ {t.first}
          </button>
          <button
            className="replay-btn"
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            disabled={currentIndex === 0}
            aria-label={t.previous}
          >
            ◀ {t.previous}
          </button>
          <button
            className={`replay-btn ${autoPlay ? "playing" : ""}`}
            onClick={() => setAutoPlay(!autoPlay)}
            aria-label={autoPlay ? t.pause : t.play}
          >
            {autoPlay ? t.pause : t.play}
          </button>
          <button
            className="replay-btn"
            onClick={() => setCurrentIndex((i) => Math.min(timeline.length - 1, i + 1))}
            disabled={currentIndex >= timeline.length - 1}
            aria-label={t.next}
          >
            {t.next} ▶
          </button>
          <button
            className="replay-btn"
            onClick={() => setCurrentIndex(timeline.length - 1)}
            disabled={currentIndex >= timeline.length - 1}
            aria-label={t.last}
          >
            {t.last} ⏭
          </button>
        </div>

        {currentEntry && (
          <button className="replay-btn replay-btn--primary" onClick={handleReplayFromHere}>
            {t.replayFromHere}
          </button>
        )}
      </div>

      {currentEntry && (
        <div className="replay-current-detail">
          <h3>{t.currentEntry}</h3>
          <div className="replay-detail-row">
            <strong>{t.time}:</strong> <span>{formatTime(currentEntry.time)}</span>
          </div>
          <div className="replay-detail-row">
            <strong>{t.confidence}:</strong>
            <span className={getConfidenceClass(currentEntry.confidence)}>{getConfidenceLabel(currentEntry.confidence)}</span>
          </div>
          <div className="replay-detail-row">
            <strong>{t.text}:</strong>
            <p dir={isRtl ? "rtl" : "ltr"}>{getEntryText(currentEntry)}</p>
          </div>
        </div>
      )}
    </div>
  );
}