import { words } from "./words";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { type ChatMessage, sendChatMessage, waitForRun } from "./api";
import { type Lang, shortRef } from "./i18n";
import { IconAssistant, IconClose, IconMic, IconSend } from "./icons";

import { DIALECT, SITE, SPEECH_LANG } from "./site";

type Register = "msa" | "dialect";

interface Recognition {
  processLocally: boolean;
  lang: string;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  start: () => void;
  stop: () => void;
}

function recognitionCtor(): (new () => Recognition) | null {
  const w = window as unknown as Record<string, unknown>;
  return ((w.SpeechRecognition ?? w.webkitSpeechRecognition) as (new () => Recognition) | undefined) ?? null;
}

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/** The fixed Ask pill and the Ask AEGIS overlay. Answers come from the incident chat endpoint. */
export function AskAegis({ lang, runId }: { lang: Lang; runId: string }) {
  const [register, setRegister] = useState<Register>("msa");
  const base = SITE[lang].ask;
  const copy = lang === "ar" && register === "dialect" ? { ...base, ...DIALECT } : base;
  const chatLang = lang === "ar" && register === "dialect" ? "ar-EG" : lang;

  const [open, setOpen] = useState(false);
  const [pillText, setPillText] = useState("");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState<"" | "starting" | "analysing" | "thinking">("");
  const [failed, setFailed] = useState(false);
  const [listening, setListening] = useState<"" | "pill" | "overlay">("");
  const [micMissing, setMicMissing] = useState(false);
  // Why the mic did not work, shown in place of the input's placeholder (no layout shift).
  const [micNote, setMicNote] = useState<"" | "micUnavailable" | "micDenied" | "micFailed">("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const pillInputRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<Recognition | null>(null);
  const logRef = useRef<HTMLOListElement>(null);

  const blockedCount = messages.reduce((n, m) => n + (m.guardian_blocked?.length ?? 0), 0);

  const pending = useRef<AbortController | null>(null);
  const cancel = useCallback(() => {
    pending.current?.abort();
    pending.current = null;
    const rec = recRef.current;
    recRef.current = null;
    rec?.stop();
  }, []);
  useEffect(() => {
    const pause = () => {
      if (document.hidden) {
        cancel();
        setListening("");
        setBusy("");
      }
    };
    document.addEventListener("visibilitychange", pause);
    return () => {
      document.removeEventListener("visibilitychange", pause);
      cancel();
    };
  }, [cancel]);
  const close = useCallback(() => {
    cancel();
    setListening("");
    setBusy("");
    setOpen(false);
  }, [cancel]);

  useEffect(() => {
    // The pill that opened the chat remounts on close: return focus once it is back.
    const opener = openerRef.current;
    if (open || !opener) return;
    openerRef.current = null;
    (opener.isConnected ? opener : pillInputRef.current)?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.classList.add("no-scroll");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("no-scroll");
    };
  }, [open, close]);

  useEffect(() => {
    logRef.current?.lastElementChild?.scrollIntoView({ block: "end" });
  }, [messages, busy]);

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text || busy || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]);
    const current = () => pending.current === controller;
    setBusy("thinking");
    setFailed(false);
    const next: ChatMessage[] = [...messages, { role: "user", content: text, lang: chatLang }];
    setMessages(next);
    setInput("");
    try {
      const id = runId;
      // The question waits for the plan: asked of a run still analysing, it would be
      // answered from an empty state ("nothing reported so far").
      await waitForRun(
        id,
        () => {
          if (current()) setBusy("analysing");
        },
        1000,
        28000,
        signal,
      );
      if (!current()) return;
      setBusy("thinking");
      const reply = await sendChatMessage(id, next, chatLang, signal);
      if (!current()) return;
      setMessages([
        ...next,
        {
          role: "assistant",
          content: reply.response,
          model: reply.model,
          lang: chatLang,
          sources: reply.sources,
          what_if_triggered: reply.what_if_triggered,
          guardian_blocked: reply.guardian_blocked,
        },
      ]);
    } catch {
      if (current()) setFailed(true);
    } finally {
      if (current()) {
        pending.current = null;
        setBusy("");
      }
    }
  };

  const openWith = (question?: string) => {
    openerRef.current = document.activeElement as HTMLElement | null;
    setOpen(true);
    if (question) void ask(question);
  };

  const listen = (target: "pill" | "overlay") => {
    const Ctor = recognitionCtor();
    if (!Ctor) {
      setMicMissing(true);
      setMicNote("micUnavailable");
      return;
    }
    setMicNote("");
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = new Ctor();
    if (!("processLocally" in rec)) {
      setMicNote("micUnavailable");
      return;
    }
    rec.processLocally = true;
    if (!rec.processLocally) {
      setMicNote("micUnavailable");
      return;
    }
    rec.lang = SPEECH_LANG[lang];
    rec.interimResults = false;
    rec.onresult = (ev) => {
      if (recRef.current !== rec) return;
      const said = ev.results[0]?.[0]?.transcript ?? "";
      if (target === "pill") setPillText(said);
      else setInput(said);
    };
    rec.onend = () => {
      if (recRef.current === rec) {
        recRef.current = null;
        setListening("");
      }
    };
    rec.onerror = (ev) => {
      setListening("");
      if (ev.error === "aborted") return;
      setMicNote(
        ev.error === "not-allowed" || ev.error === "service-not-allowed" ? "micDenied" : "micFailed",
      );
    };
    recRef.current = rec;
    setListening(target);
    try {
      rec.start();
    } catch {
      setListening("");
      setMicNote("micUnavailable");
    }
  };

  const submitPill = (e: FormEvent) => {
    e.preventDefault();
    const q = pillText;
    setPillText("");
    openWith(q.trim() || undefined);
  };

  const submitOverlay = (e: FormEvent) => {
    e.preventDefault();
    void ask(input);
  };

  const status =
    busy === "starting"
      ? copy.starting
      : busy === "analysing"
        ? copy.analysing
        : busy === "thinking"
          ? copy.thinking
          : "";

  return (
    <>
      <span className="visually-hidden" role="status">
        {micNote ? copy[micNote] : ""}
      </span>
      {!open && (
        <form className="ask-pill" onSubmit={submitPill} aria-label={copy.pillLabel}>
          <span className="ask-field">
            <input
              ref={pillInputRef}
              value={pillText}
              onChange={(e) => {
                recRef.current?.stop();
                recRef.current = null;
                setListening("");
                setPillText(e.target.value);
                setMicNote("");
              }}
              placeholder={micNote ? copy[micNote] : copy.pillPlaceholder}
              aria-label={copy.pillLabel}
              dir="auto"
            />
            <span aria-hidden="true">{micNote ? copy[micNote] : copy.pillPlaceholder}</span>
          </span>
          <button
            type="button"
            className={`ask-icon ${listening === "pill" ? "is-live" : ""}`}
            onClick={() => listen("pill")}
            aria-label={micMissing ? copy.micUnavailable : listening ? copy.listening : copy.mic}
            title={micMissing ? copy.micUnavailable : copy.mic}
            aria-pressed={listening === "pill"}
          >
            <IconMic />
          </button>
          <button type="submit" className="ask-open" aria-label={copy.open}>
            <IconAssistant />
            <span>{copy.heading}</span>
          </button>
        </form>
      )}

      {open && (
        <div
          className="ask-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ask-heading"
          ref={dialogRef}
        >
          <div className="ask-panel">
            <div className="ask-top">
              {lang === "ar" && (
                <div className="ask-register" role="group" aria-label={copy.register}>
                  {(["msa", "dialect"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={register === r}
                      className={register === r ? "is-on" : ""}
                      onClick={() => setRegister(r)}
                    >
                      {copy[r]}
                    </button>
                  ))}
                </div>
              )}
              {messages.length > 0 && (
                <button type="button" className="ask-text-button" onClick={() => setMessages([])}>
                  {copy.clear}
                </button>
              )}
              <button type="button" className="ask-close" onClick={close} aria-label={copy.close}>
                <IconClose />
              </button>
            </div>

            <h2 id="ask-heading" className="ask-heading">
              {copy.heading}
            </h2>
            <p className="ask-line">{copy.line}</p>
            <p className="ask-attached" role="status">
              {runId ? `${copy.attached} ${shortRef(runId)}` : copy.notAttached}
            </p>

            <div className="ask-suggestions" role="group" aria-label={copy.suggestionsLabel}>
              {copy.suggestions.map((q) => (
                <button key={q} type="button" onClick={() => void ask(q)} disabled={busy !== ""}>
                  {q}
                </button>
              ))}
            </div>

            <ol className="ask-log" ref={logRef} aria-live="polite">
              {messages.map((m, i) => (
                <li key={i} className={`ask-msg ask-${m.role}`}>
                  <span className="ask-who">{m.role === "user" ? copy.you : copy.aegis}</span>
                  <p dir="auto">{m.content}</p>
                  {m.role === "assistant" && (
                    <small>
                      {m.model ? "Gemini" : words(lang)("offline")} ·{" "}
                      <bdi>{m.sources?.slice(0, 3).join(" · ")}</bdi>
                    </small>
                  )}
                  {m.sources && m.sources.some((s) => copy.sourceNames[s]) && (
                    <p className="ask-sources">
                      <span>{copy.sources}</span>
                      {[...new Set(m.sources.map((s) => copy.sourceNames[s]).filter(Boolean))].map((name) => (
                        <span className="ask-source" key={name}>
                          {name}
                        </span>
                      ))}
                    </p>
                  )}
                  {m.guardian_blocked && m.guardian_blocked.length > 0 && (
                    <p className="ask-guard">{copy.guardWithheld(m.guardian_blocked.join(", "))}</p>
                  )}
                  {m.what_if_triggered && (
                    <p className="ask-whatif">
                      {copy.whatIfSent} <a href="#/console">{copy.openWhatIf}</a>
                    </p>
                  )}
                </li>
              ))}
              {status && <li className="ask-msg ask-status">{status}</li>}
              {failed && <li className="ask-msg ask-failed">{copy.failed}</li>}
            </ol>
            {blockedCount > 0 && (
              <p className="ask-guard-count" role="status">
                {copy.guardCount(blockedCount)}
              </p>
            )}

            <form className="ask-input" onSubmit={submitOverlay}>
              <span className="ask-field">
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => {
                    recRef.current?.stop();
                    recRef.current = null;
                    setListening("");
                    setInput(e.target.value);
                    setMicNote("");
                  }}
                  placeholder={micNote ? copy[micNote] : copy.placeholder}
                  aria-label={copy.inputLabel}
                  dir="auto"
                />
                <span aria-hidden="true">{micNote ? copy[micNote] : copy.placeholder}</span>
              </span>
              <button
                type="button"
                className={`ask-icon ${listening === "overlay" ? "is-live" : ""}`}
                onClick={() => listen("overlay")}
                aria-label={micMissing ? copy.micUnavailable : listening ? copy.listening : copy.mic}
                aria-pressed={listening === "overlay"}
              >
                <IconMic />
              </button>
              <button
                type="submit"
                className="ask-send"
                aria-label={copy.send}
                disabled={busy !== "" || !input.trim()}
              >
                <IconSend />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
