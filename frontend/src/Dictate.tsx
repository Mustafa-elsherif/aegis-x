import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "./i18n";
import type { Translate } from "./words";
type LocalEngine = {
  lang: string;
  processLocally: boolean;
  start: () => void;
  abort: () => void;
  onresult: (e: { results: { transcript: string; confidence: number }[][] }) => void;
  onerror: () => void;
  onend: () => void;
};
type Device = {
  new (): LocalEngine;
  available: (options: { langs: string[]; processLocally: true }) => Promise<string>;
};
export function Dictate({
  lang,
  t,
  done,
  disabled,
  active,
  onActive,
}: {
  lang: Lang;
  t: Translate;
  done: (s: string) => void;
  disabled: boolean;
  active: boolean;
  onActive: (v: boolean) => void;
}) {
  const ref = useRef<LocalEngine | null>(null);
  const [supported, set] = useState(false),
    [error, fail] = useState(false);
  const api = window as unknown as { SpeechRecognition?: Device; webkitSpeechRecognition?: Device };
  const Engine = api.SpeechRecognition ?? api.webkitSpeechRecognition;
  const code = { ar: "ar-EG", en: "en-US", de: "de-DE", fr: "fr-FR", it: "it-IT" }[lang];
  const stop = useCallback(() => {
    const e = ref.current;
    ref.current = null;
    e?.abort();
    onActive(false);
  }, [onActive]);
  useEffect(() => {
    let live = true;
    if (Engine?.available && "processLocally" in Engine.prototype)
      Engine.available({ langs: [code], processLocally: true })
        .then((s) => {
          if (live) set(s === "available");
        })
        .catch(() => {});
    const pause = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", pause);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", pause);
      stop();
    };
  }, [Engine, code, stop]);
  useEffect(() => {
    if (active) {
      const timeout = setTimeout(stop, 30000);
      return () => clearTimeout(timeout);
    }
  }, [active, stop]);
  if (!supported || !Engine) return <small>{t("deviceOff")}</small>;
  return (
    <>
      <button
        disabled={disabled}
        onClick={() => {
          if (active) {
            stop();
            return;
          }
          try {
            const e = new Engine();
            ref.current = e;
            e.lang = code;
            e.processLocally = true;
            if (!e.processLocally) throw Error();
            e.onresult = (ev) => {
              if (e === ref.current) {
                const text = ev.results[0]?.[0]?.transcript;
                if (text?.trim()) done(text);
                else fail(true);
                stop();
              }
            };
            e.onerror = () => {
              if (e === ref.current) {
                fail(true);
                stop();
              }
            };
            e.onend = () => {
              if (e === ref.current) {
                ref.current = null;
                onActive(false);
              }
            };
            fail(false);
            onActive(true);
            e.start();
          } catch {
            stop();
            fail(true);
          }
        }}
      >
        {active ? "● " + t("stop") : t("device")}
      </button>
      {error && <small>{t("unavailable")}</small>}
    </>
  );
}
