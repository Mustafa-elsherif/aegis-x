import { useEffect, useRef, useState } from "react";
import { friendlyError, transcribeVoice } from "./api";
import { localDigits, type Lang } from "./i18n";
import type { ConsoleCopy } from "./consoleCopy";
import { toWav } from "./wav";

const MAX_SECONDS = 90;

type State = "idle" | "recording" | "working";

/** Record a spoken report; the server transcribes it word for word, dialect kept. */
export function VoiceReport({
  c,
  errors,
  lang,
  onTranscript,
}: {
  c: ConsoleCopy["voice"];
  lang: Lang;
  errors: ConsoleCopy["errors"];
  onTranscript: (text: string) => void;
}) {
  const [state, setState] = useState<State>("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [heard, setHeard] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<number | null>(null);

  const stopTimer = () => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
  };

  useEffect(
    () => () => {
      stopTimer();
      const r = recorder.current;
      if (r && r.state !== "inactive") {
        r.onstop = null;
        r.stop();
        r.stream.getTracks().forEach((t) => t.stop());
      }
    },
    [],
  );

  const finish = async (chunks: Blob[], type: string) => {
    setState("working");
    try {
      const wav = await toWav(new Blob(chunks, { type }));
      const out = await transcribeVoice(wav);
      if (!out.transcript) {
        setError(c.empty);
      } else {
        setHeard(out.model);
        onTranscript(out.transcript);
      }
    } catch (err) {
      setError(friendlyError(err, { ...errors, failed: c.failed }, { 503: c.unavailable }));
    } finally {
      setState("idle");
    }
  };

  const start = async () => {
    setError(null);
    setHeard(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError(c.unsupported);
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError(c.denied);
      return;
    }
    const chunks: Blob[] = [];
    const r = new MediaRecorder(stream);
    r.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    r.onstop = () => {
      stopTimer();
      stream.getTracks().forEach((t) => t.stop());
      void finish(chunks, r.mimeType);
    };
    recorder.current = r;
    r.start();
    setSeconds(0);
    setState("recording");
    const began = Date.now();
    timer.current = window.setInterval(() => {
      const s = Math.floor((Date.now() - began) / 1000);
      setSeconds(s);
      if (s >= MAX_SECONDS && r.state === "recording") r.stop();
    }, 250);
  };

  const stop = () => {
    if (recorder.current?.state === "recording") recorder.current.stop();
  };

  const clock = localDigits(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`, lang);

  return (
    <div className="console-voice">
      {state === "recording" ? (
        <button type="button" className="console-voice-button is-recording" onClick={stop}>
          <span className="console-voice-dot" aria-hidden="true" />
          {c.stop}
          <span className="console-voice-clock" dir="ltr">
            {clock}
          </span>
        </button>
      ) : (
        <button type="button" className="console-voice-button" onClick={() => void start()} disabled={state === "working"}>
          {state === "working" ? c.transcribing : c.record}
        </button>
      )}
      <p className="console-hint">{c.hint}</p>
      {heard && <p className="console-hint">{`${c.done} (${heard})`}</p>}
      {error && <p className="console-error">{error}</p>}
    </div>
  );
}
