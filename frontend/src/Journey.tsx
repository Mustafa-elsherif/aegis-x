import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import type { Lang } from "./i18n";
import { Masthead, Availability, Mark } from "./Surface";
import { getReferenceIncident, getReferenceIncidents, type ReferenceIncident } from "./api";
import { storyWords } from "./story";
import { areaName, languages, words, type Translate, type Word } from "./words";
import {
  amend,
  changed,
  empty,
  egypt,
  facts,
  payload,
  type Review,
  disputed,
  post,
  type Draft,
  type Edit,
  type Entrance,
  type Source,
  type Trace,
} from "./report";
import type { Checked } from "./Review";
import { LoadBoundary } from "./LoadBoundary";
const Media = lazy(() => import("./Inputs").then((m) => ({ default: m.Media })));
const Directory = lazy(() => import("./Inputs").then((m) => ({ default: m.Directory })));
const Sample = lazy(() => import("./Inputs").then((m) => ({ default: m.Sample })));
const Decision = lazy(() => import("./Decision").then((m) => ({ default: m.Decision })));
const HomeStory = lazy(() => import("./HomeStory").then((m) => ({ default: m.HomeStory })));
const TraceTable = lazy(() => import("./Decision").then((m) => ({ default: m.TraceTable })));
import "./journey.css";

type Props = { lang: Lang; setLang: (l: Lang) => void; page: string };
type Step = "event" | "place" | "brief" | "review";
type Sheet =
  | "witness"
  | "snap"
  | "reading"
  | "ask"
  | "sample"
  | "voice"
  | "photo"
  | "directory"
  | "system"
  | "revisions";
type Snapshot = { draft: Draft; fields: Word[] };

export function Language({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <select
      className="ax-lang"
      aria-label={words(lang)("language")}
      value={lang}
      onChange={(e) => setLang(e.target.value as Lang)}
    >
      {Object.entries(languages).map(([id, name]) => (
        <option key={id} value={id} lang={id}>
          {name}
        </option>
      ))}
    </select>
  );
}

function Numbers({ t, small = false }: { t: Translate; small?: boolean }) {
  const [local, setLocal] = useState(false);
  const [dial, setDial] = useState(false);
  const plates = (
    <ul className="ax-list">
      {egypt.services.map(([name, num, url]) => (
        <li key={num}>
          {local ? (
            <a
              className="ax-plate"
              href={"tel:" + num}
              onClick={() => {
                window.speechSynthesis?.cancel();
                setDial(true);
              }}
            >
              <bdi dir="ltr">{num}</bdi> <span>{t(name)}</span>
            </a>
          ) : (
            <div className="ax-plate plate">
              <bdi dir="ltr">{num}</bdi> <span>{t(name)}</span>
            </div>
          )}
          <a
            className="ax-ref src"
            aria-label={t("source") + " " + num}
            href={url}
            target="_blank"
            rel="noreferrer"
            title={egypt.reviewed}
          >
            {t("source")}
          </a>
        </li>
      ))}
    </ul>
  );
  if (small) {
    return (
      <section className="ax-numbers compact" aria-label={t("egypt")}>
        <div>
          <strong>
            <Mark icon="call" />
            {t("callNumbers")}
          </strong>
          <div>{t("danger")}</div>
          <div className="ax-meta">{t("abroad")}</div>
        </div>
        {plates}
        <label className="ax-check">
          <input type="checkbox" checked={local} onChange={(e) => setLocal(e.target.checked)} />
          {t("here")}
        </label>
        {dial && <p role="status">{t("phone")}</p>}
      </section>
    );
  }
  const story = storyWords(document.documentElement.lang as Lang);
  return (
    <section className="hero-call ax-numbers" aria-label={t("egypt")}>
      <p>
        <b>{story("callFirst")}</b> {story("callNever")}
      </p>
      {plates}
      <label className="ax-check">
        <input type="checkbox" checked={local} onChange={(e) => setLocal(e.target.checked)} />
        {t("here")}
      </label>
      {dial && <p role="status">{t("phone")}</p>}
    </section>
  );
}

function Choices<K extends Word | "?">({
  t,
  items,
  value,
  change,
}: {
  t: Translate;
  items: readonly K[];
  value: K;
  change: (k: K) => void;
}) {
  return (
    <div className={"ax-row choices" + (items[0] === "smoke" ? " event-pick" : "")}>
      {items.map((k) => (
        <button key={k} data-choice={k} aria-pressed={k === value} onClick={() => change(k)}>
          {items[0] === "smoke" && <Mark icon={k as Draft["observation"]} />}
          {t(k)}
        </button>
      ))}
    </div>
  );
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const trigger = document.activeElement;
    el.showModal();
    return () => {
      el.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
      window.speechSynthesis?.cancel();
    };
  }, []);
  return (
    <dialog ref={ref} className="ax-dialog" onCancel={close} aria-label={title}>
      <div className="ax-line">
        <h2>{title}</h2>
        <button aria-label={words(document.documentElement.lang as Lang)("closeSheet")} onClick={close}>
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}

function Library({ lang, start }: { lang: Lang; start: () => void }) {
  const t = words(lang);
  const [items, setItems] = useState<ReferenceIncident[]>([]);
  const [failed, setFailed] = useState(false);
  const [reload, refresh] = useState(0);
  const [active, setActive] = useState("");
  const [timeline, setTimeline] = useState<
    { time: string; fact: { en: string; ar: string }; source_url?: string; confidence?: string }[]
  >([]);
  const [trace, setTrace] = useState<Trace>();
  const [busy, setBusy] = useState(false);
  const code = lang === "ar" ? "ar" : "en";
  useEffect(() => {
    const ctrl = new AbortController();
    getReferenceIncidents(ctrl.signal)
      .then((rows) => {
        if (!ctrl.signal.aborted) setItems(rows);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setFailed(true);
      });
    return () => ctrl.abort();
  }, [reload]);
  useEffect(() => {
    if (!active) return;
    const ctrl = new AbortController();
    getReferenceIncident(active, ctrl.signal)
      .then((data) => {
        if (!Array.isArray(data.timeline)) throw Error();
        if (!ctrl.signal.aborted) setTimeline(data.timeline as typeof timeline);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setFailed(true);
      });
    return () => ctrl.abort();
  }, [active, reload]);
  return (
    <div className="ax-library">
      <h1>{t("practice")}</h1>
      <p>{t("learn")}</p>
      <div className="ax-split">
        <section className="ax-panel">
          <figure>
            <img src="/photos/tahya-misr-bridge.jpg" alt={t("bridgePhoto")} width="784" height="441" />
            <figcaption>
              {t("bridgePhoto")}{" "}
              <a
                href="https://commons.wikimedia.org/wiki/File:Tahya_Misr_Axis_Bridge01.jpg"
                target="_blank"
                rel="noreferrer"
              >
                Faris El-Gwely
              </a>
              , CC BY-SA 4.0
            </figcaption>
          </figure>
          <h2>{t("training")}</h2>
          <p>{t("prompt")}</p>
          <button id="exercise" className="primary" onClick={start}>
            {t("start")}
          </button>
        </section>
        <section className="ax-panel">
          <h2>{t("history")}</h2>
          {!failed && !items.length && <small role="status">{t("loadingNow")}</small>}
          {items.map((item) => (
            <div key={item.id}>
              <button
                disabled={busy}
                aria-expanded={item.id === active}
                className="ax-history"
                onClick={() => {
                  setTimeline([]);
                  setFailed(false);
                  setTrace(undefined);
                  setActive(active === item.id ? "" : item.id);
                }}
              >
                <span dir="auto">{areaName(item.id, t)}</span>
                <bdi>{item.date}</bdi>
              </button>
              {active === item.id && (
                <div className="ax-stack">
                  <small>
                    {t("original")} · {languages[code]}
                  </small>
                  {!timeline.length && !failed && <p role="status">{t("loadingNow")}</p>}
                  {timeline.map((row, i) => (
                    <p key={i}>
                      <bdi>{row.time}</bdi> · <bdi lang={code}>{row.fact[code] ?? row.fact.en}</bdi>{" "}
                      <small>
                        {["press", "official", "conflicting"].includes(row.confidence ?? "")
                          ? t(row.confidence as Word)
                          : row.confidence}
                      </small>{" "}
                      {row.source_url && /^https?:/.test(row.source_url) && (
                        <a target="_blank" rel="noreferrer" href={row.source_url}>
                          {t("source")}
                        </a>
                      )}
                    </p>
                  ))}
                  <p>
                    {t("history")} · {t("archived")}
                  </p>
                  <button
                    disabled={busy}
                    onClick={() => {
                      setBusy(true);
                      post<Trace>("practice/history/" + active, {})
                        .then(setTrace)
                        .catch(() => setFailed(true))
                        .finally(() => setBusy(false));
                    }}
                  >
                    {busy ? "…" : t("run")}
                  </button>
                  {trace && (
                    <LoadBoundary lang={lang}>
                      <Suspense fallback={<p role="status">{t("loadingNow")}</p>}>
                        <TraceTable lang={lang} trace={trace} t={t} />
                      </Suspense>
                    </LoadBoundary>
                  )}
                </div>
              )}
            </div>
          ))}
          {failed && (
            <p role="alert">
              {t("unavailable")}{" "}
              <button
                onClick={() => {
                  setFailed(false);
                  refresh((x) => x + 1);
                }}
              >
                {t("refresh")}
              </button>
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

function Witness({ lang, accept }: { lang: Lang; accept: (s: Draft["second"]) => void }) {
  const [l, set] = useState(lang);
  const [answer, choose] = useState<Entrance>("?");
  const [source, how] = useState<Source>("?");
  const w = words(l);
  return (
    <div className="ax-stack" lang={l} dir={l === "ar" ? "rtl" : "ltr"}>
      <Language lang={l} setLang={set} />
      <h2>{w("entrance")}</h2>
      <p>{w("note")}</p>
      <Choices t={w} items={["E", "W", "?"] as const} value={answer} change={choose} />
      <strong>{w("account")}</strong>
      <Choices t={w} items={["seen", "heard", "relayed", "?"] as const} value={source} change={how} />
      <p>
        {w(answer)} · {w(source)}
      </p>
      <button
        className="primary"
        id="accept"
        onClick={() => accept({ answer, lang: l, source, wording: w(answer), at: new Date().toISOString() })}
      >
        {w("confirm")}
      </button>
    </div>
  );
}

function Assistant({
  d,
  t,
  practice,
  prior,
  change,
  close,
}: {
  d: Draft;
  t: Translate;
  practice: boolean;
  prior?: Draft;
  change: Edit;
  close: () => void;
}) {
  const [q, ask] = useState("");
  const [response, set] = useState("");
  const f = facts(d, t);
  const controller = useRef<AbortController | undefined>(undefined);
  useEffect(() => {
    const cancel = () => controller.current?.abort();
    return cancel;
  }, [d]);
  const [calculated, mark] = useState(false);
  const [correction, propose] = useState<Entrance>();
  function answer(text: string) {
    controller.current?.abort();
    mark(false);
    propose(undefined);
    const west =
      /^(?:قصدي |i mean |correction |intendo |ich meine |je veux dire )?(?:المدخل الغربي|west entrance|entrée ouest|westeingang|ingresso ovest)$/i;
    const east =
      /^(?:قصدي |i mean |correction |intendo |ich meine |je veux dire )?(?:المدخل الشرقي|east entrance|entrée est|osteingang|ingresso est)$/i;
    if (west.test(text.trim()) || east.test(text.trim())) {
      const e = west.test(text.trim()) ? "W" : "E";
      propose(e);
      set(t("proposal") + " · " + t("entrance") + " · " + t(d.entrance) + " → " + t(e));
      return;
    }
    if (!text.trim()) return;
    if (
      /police|ambulance|fire service|إسعاف|اسعاف|نجدة|الطوارئ|اتصل|شرطة|مطافي|emergenc|polizei|rettung|pompiers|polizia/i.test(
        text,
      )
    )
      set(
        practice
          ? t("safe")
          : t("egypt") + " · " + egypt.services.map(([k, n]) => t(k) + " " + n).join(" · "),
      );
    else if (
      text === t("question") ||
      /uncertain|unknown|مؤكد|ناقص|unclear|مش عارف|incertain|unklar|unsicher|incerto/i.test(text)
    ) {
      const missing = (Object.keys(f) as Word[]).filter((k) => f[k] === t("?") || f[k]?.includes(t("?")));
      set(
        [disputed(d) ? t("conflict") : "", ...missing.map((k) => t(k) + " · " + t("?"))]
          .filter(Boolean)
          .join("\n") || t("human"),
      );
    } else if (
      practice &&
      (text === t("basisQuestion") || /why|ليه|لماذا|pourquoi|warum|perché/i.test(text))
    ) {
      const ctrl = new AbortController();
      controller.current = ctrl;
      set("…");
      post<Review>(
        "practice/review",
        payload(d, d.crossing === "closed" ? "open" : "closed"),
        AbortSignal.any([ctrl.signal, AbortSignal.timeout(8000)]),
      )
        .then((r) => {
          if (ctrl.signal.aborted || r.revision !== d.revision) return;
          mark(true);
          set(
            [
              disputed(d) ? t("conflict") : "",
              ...[r.baseline, r.alternative].flatMap(
                (o, i) =>
                  o?.scenarios.map(
                    (s) =>
                      (i ? t("scenario") : t("base")) +
                      " · " +
                      t(s.entrance) +
                      " · " +
                      t(s.crossing) +
                      " → A " +
                      (s.paths.A.metres ?? "—") +
                      " m / B " +
                      (s.paths.B.metres ?? "—") +
                      " m",
                  ) ?? [],
              ),
              t("caution"),
              "Dijkstra · " + r.ledger.at(-1)?.id,
            ]
              .filter(Boolean)
              .join("\n"),
          );
        })
        .catch(() => {
          if (!ctrl.signal.aborted) set(t("unavailable"));
        });
    } else if (/why|ليه|لماذا|pourquoi|warum|perché/i.test(text))
      set(disputed(d) ? t("conflict") + " · " + t("source") + " 01 / 02" : t("unknown"));
    else if (/where|مكان|location|entrance|مدخل|lieu|ort\b|luogo|dove/i.test(text))
      set(
        t("place") +
          " · " +
          (prior && changed(prior, d, "place") ? facts(prior, t).place + " → " : "") +
          f.place +
          " · " +
          t("source") +
          " 01" +
          (d.second ? " / 02" : ""),
      );
    else if (text === t("brief") || /brief|ملخص|résumé|zusammenfassung|riepilogo/i.test(text))
      set(Object.values(f).join("\n"));
    else set(t("unknown") + " · " + t("question"));
  }
  return (
    <div className="ax-stack">
      <div className="ax-row">
        {practice && (
          <button
            onClick={() => {
              ask(t("basisQuestion"));
              answer(t("basisQuestion"));
            }}
          >
            {t("basisQuestion")}
          </button>
        )}
        {(["question", "brief"] as const).map((k) => (
          <button
            key={k}
            onClick={() => {
              ask(t(k));
              answer(t(k));
            }}
          >
            {t(k)}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          answer(q);
        }}
      >
        <input
          aria-label={t("ask")}
          maxLength={300}
          dir="auto"
          value={q}
          onChange={(e) => {
            controller.current?.abort();
            mark(false);
            propose(undefined);
            ask(e.target.value);
            set("");
          }}
        />
        <button className="primary">{t("ask")}</button>
      </form>
      {response && (
        <div role="status" className="ax-answer">
          {response}
        </div>
      )}
      {correction && (
        <button
          className="primary"
          onClick={() => {
            change({ entrance: correction, coordinates: undefined });
            close();
          }}
        >
          {t("replace")}
        </button>
      )}
      <small>
        {calculated ? t("calculated") : t("offline")} · {t("source")} {t("brief")} · R{d.revision}
      </small>
    </div>
  );
}

function Session({ lang, setLang, page, exercise, leave }: { exercise: boolean; leave: () => void } & Props) {
  const t = words(lang);
  const [d, setDraft] = useState(empty);
  const [prior, keep] = useState<Draft[]>([]);
  const [snap, setSnap] = useState<Snapshot>();
  const [previous, setPrevious] = useState<Snapshot>();
  const [fields, select] = useState<Word[]>([]);
  const [step, move] = useState<Step>("event");
  const [sheet, show] = useState<Sheet>();
  const [sample, setSample] = useState<import("./api").Detection[]>();
  const [redacted, redact] = useState(false);
  const [copy, setCopy] = useState("");
  const [trace, setTrace] = useState<Trace>();
  const [checked, check] = useState<Checked>();
  const [requests, record] = useState<Word[]>([]);
  const requested = (k: Word) => record((old) => (old.includes(k) ? old : [...old, k]));
  const status = requests.length ? t("requested") + " · " + requests.map(t).join(" / ") : t("draft");
  const latest = useRef(0);
  const home = page === "home";
  const st = storyWords(lang);
  // The first screen comes first. What explains it loads once the browser is idle.
  const [settled, settle] = useState(false);
  useEffect(() => {
    if (!home) return;
    const later = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 300));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = later(() => settle(true), { timeout: 2500 });
    return () => cancel(id);
  }, [home]);
  const operator = page === "analysis" || (step === "review" && !home);
  const typing = useRef("");
  const change: Edit = (patch) => {
    latest.current++;
    const field = Object.keys(patch)[0];
    const grouped =
      ["text", "landmark", "direction", "injuries"].includes(field) &&
      document.activeElement?.matches("textarea,input");
    if (!grouped || typing.current !== field) keep((old) => [...old.slice(-18), d]);
    typing.current = grouped ? field : "";
    setTrace(undefined);
    setDraft(amend(d, patch));
  };
  const undo = () => {
    if (!prior.length) return;
    typing.current = "";
    latest.current++;
    setDraft(
      amend(d, { ...empty(), second: undefined, coordinates: undefined, image: undefined, ...prior.at(-1)! }),
    );
    keep(prior.slice(0, -1));
    setTrace(undefined);
  };
  const go = (next: Step) => {
    move(next);
    show(undefined);
    if (!exercise && page !== "console") window.location.assign("#/console");
    window.scrollTo(0, 0);
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLButtonElement>(".ax-steps button[aria-current=step]")
        ?.focus({ preventScroll: true }),
    );
  };
  const [lastPage, remember] = useState(page);
  if (page !== lastPage) {
    remember(page);
    show(undefined);
    setCopy("");
    redact(false);
    if (page === "home") move("event");
  }
  const [rate, speed] = useState(1);

  const reading = sheet === "reading" && redacted;
  const current = facts(
    reading
      ? {
          ...d,
          date: "",
          time: "",
          text: "",
          injuries: "",
          coordinates: undefined,
          direction: "",
          landmark: "",
        }
      : d,
    t,
  );
  const keys = Object.keys(current) as Word[];
  const baseline = snap ? facts(snap.draft, t) : {};

  const changes = snap
    ? [...new Set([...keys, ...snap.fields])].filter((k) =>
        snap.fields.includes(k) ? changed(snap.draft, d, k) : changed(empty(), d, k),
      )
    : [];
  const text = (exercise ? t("safe") + "\n" : "") + keys.map((k) => t(k) + " " + current[k]).join("\n");
  useEffect(() => () => window.speechSynthesis?.cancel(), [sheet, page, lang]);
  const close = () => {
    show(undefined);
    setCopy("");
    redact(false);
  };
  const overview = (
    <div className="ax-summary">
      <div className="ax-line">
        <strong>{t("brief")}</strong>
        <small dir="ltr">R{d.revision}</small>
      </div>
      {keys.map((k) => (
        <p key={k}>
          <span>{t(k)}</span>
          <bdi>
            {k === "event" && !reading && d.text.trim() ? (
              <>
                {d.observation !== "?" && t(d.observation) + " · "}
                <bdi dir="auto">{d.text}</bdi>
              </>
            ) : (
              current[k]
            )}
          </bdi>
        </p>
      ))}
      <small>{exercise ? t("safe") + " · " + t("human") : status}</small>
    </div>
  );
  const input = (
    <textarea
      dir="auto"
      maxLength={1000}
      id="observation"
      rows={home ? 3 : 2}
      onInput={(e) => {
        if (home) {
          const el = e.currentTarget;
          el.style.height = "auto";
          el.style.height = Math.min(el.scrollHeight + 2, window.innerHeight * 0.35) + "px";
        }
      }}
      placeholder={home ? t("describe") : t("hint")}
      aria-label={t("event")}
      value={d.text}
      onChange={(e) =>
        change({
          text: e.target.value,
          ...(/بعيد عن المكان|away from the (scene|incident)/i.test(e.target.value) ? { remote: true } : {}),
        })
      }
    />
  );
  const archive = prior.map((version, i) => ({ version, after: prior[i + 1] ?? d })).reverse();
  const restore = (version: Draft) => {
    typing.current = "";
    change({ ...empty(), second: undefined, coordinates: undefined, image: undefined, ...version });
    close();
  };
  if (page === "paused") return null;
  const header = <Masthead lang={lang} setLang={setLang} page={page} leave={exercise ? leave : undefined} />;
  const witness = sheet === "witness";
  const wait = (
    <p role="status" className="pending-line">
      {t("loadingNow")}
    </p>
  );
  return (
    <div
      className="journey"
      data-route={page}
      onBlur={() => {
        typing.current = "";
      }}
    >
      {!witness && (
        <div>
          {header}
          {home ? (
            <main className="entry home">
              <section className="hero">
                <div className="hero-plan">
                  <picture>
                    <source media="(max-width: 760px)" srcSet="/city/cairo-plan-tall.webp" />
                    <img
                      src="/city/cairo-plan-2200.webp"
                      srcSet="/city/cairo-plan-1400.webp 1400w, /city/cairo-plan-2200.webp 2200w, /city/cairo-plan-3200.webp 3200w"
                      sizes="100vw"
                      width="3600"
                      height="2100"
                      alt=""
                      fetchPriority="high"
                    />
                  </picture>
                </div>
                <div className="in">
                  <div className="hero-words">
                    <p className="where">{st("where")}</p>
                    <h1>{st("headline")}</h1>
                    <p className="lede">{st("lede")}</p>
                    <div className="hero-actions">
                      <a className="btn btn-flare" href="#call-brief">
                        <Mark icon="brief" />
                        {st("openCall")}
                      </a>
                      <a className="btn" href="#/demo">
                        <Mark icon="practice" />
                        {st("openDemo")}
                      </a>
                    </div>
                    <Numbers t={t} />
                  </div>
                  <div className="paper" id="call-brief">
                    <p className="paper-head">
                      <b>AEGIS X</b>
                      <span>{t("brief")}</span>
                    </p>
                    <section className="compose">
                      <h2>{t("headline")}</h2>
                      <p>{t("sub")}</p>
                      <div className="write">
                        {input}
                        <div className="compose-actions">
                          <button title={t("voice")} aria-label={t("voice")} onClick={() => show("voice")}>
                            <Mark icon="voice" />
                          </button>
                          <button title={t("photo")} aria-label={t("photo")} onClick={() => show("photo")}>
                            <Mark icon="photo" />
                          </button>
                          <button id="begin" className="primary" onClick={() => go("event")}>
                            {t("moveOn")}
                          </button>
                        </div>
                      </div>
                      <div className="compose-links">
                        <small>
                          <Mark icon="lock" />
                          {status}
                        </small>
                        <button className="text-action" onClick={() => go("event")}>
                          <Mark icon="choices" />
                          {t("silent")}
                        </button>
                      </div>
                    </section>
                  </div>
                </div>
                <p className="plate-note">{st("planCredit")}</p>
              </section>
              <Suspense fallback={null}>{settled && <HomeStory lang={lang} />}</Suspense>
            </main>
          ) : page === "analysis" && !d.received ? (
            <main className="ops-entry">
              <section>
                <h1>{t("intelligence")}</h1>
                <p>{t("expert")}</p>
                <a className="primary" href="#/console/model">
                  {t("model")} <Mark icon="next" />
                </a>
                <small>{t("separate")}</small>
                <button onClick={() => go("event")}>
                  <Mark icon="event" />
                  {t("report")}
                </button>
                <button onClick={() => show("directory")}>
                  <Mark icon="location" />
                  {t("directory")}
                </button>
                <a href="#/demo">
                  <Mark icon="practice" /> {t("practice")}
                </a>
              </section>
              <aside>
                <h2>{t("system")}</h2>
                <Availability t={t} />
              </aside>
            </main>
          ) : page === "demo" ? (
            <main>
              <Library
                lang={lang}
                start={() => {
                  location.hash = "#/exercise";
                }}
              />
            </main>
          ) : (
            <main>
              <nav className="ax-steps" aria-label={t("stepLabel")}>
                {(["event", "place", "brief", "review"] as const).map((key, i) => (
                  <button
                    key={key}
                    data-step={key}
                    aria-current={(operator ? key === "review" : key === step) ? "step" : undefined}
                    onClick={() => go(key)}
                  >
                    <Mark icon={key === "place" ? "location" : key} />
                    <span>{t(i === 1 ? "location" : key)}</span>
                  </button>
                ))}
              </nav>
              {operator ? (
                <LoadBoundary lang={lang}>
                  <Suspense fallback={wait}>
                    <Decision
                      d={d}
                      status={status}
                      onReview={() => requested("check")}
                      checked={checked}
                      save={check}
                      prior={prior.at(-1)}
                      exercise={exercise}
                      t={t}
                      lang={lang}
                      trace={trace}
                      setTrace={(x) => {
                        if (latest.current === d.revision) setTrace(x);
                      }}
                      edit={() => go("place")}
                      ask={() => show("ask")}
                      directory={() => show("directory")}
                    />
                  </Suspense>
                </LoadBoundary>
              ) : (
                <div className="ax-split" data-intake={step}>
                  <section className="ax-panel ax-stack">
                    <div className="ax-line ax-title">
                      <h1>{t(step === "event" ? "headline" : step)}</h1>
                      {!!prior.length && <button onClick={undo}>{t("undo")}</button>}
                    </div>
                    {step === "event" && (
                      <>
                        <Choices
                          t={t}
                          items={["smoke", "fire", "injury", "other", "?"] as const}
                          value={d.observation}
                          change={(observation) => change({ observation })}
                        />
                        {input}
                        <strong>{t("account")}</strong>
                        <Choices
                          t={t}
                          items={["seen", "heard", "relayed", "?"] as const}
                          value={d.source}
                          change={(source) => change({ source })}
                        />
                        <div className="ax-row attachments">
                          {exercise ? (
                            <button id="sample" onClick={() => show("sample")}>
                              {t("sample")} {sample ? "✓" : "+"}
                            </button>
                          ) : (
                            <>
                              <button onClick={() => show("voice")}>
                                <Mark icon="voice" />
                                {t("voice")} +
                              </button>
                              <button onClick={() => show("photo")}>
                                <Mark icon="photo" />
                                {t("photo")} +
                              </button>
                            </>
                          )}
                          <button className="primary" onClick={() => go("place")}>
                            {t("next")} <Mark icon="next" />
                          </button>
                        </div>
                        <details>
                          <summary>{t("details")}</summary>
                          <label>
                            {t("time")}
                            <input
                              type="time"
                              value={d.time}
                              onChange={(e) => change({ time: e.target.value })}
                            />
                          </label>
                          <label>
                            {t("dateSeen")}
                            <input
                              type="date"
                              value={d.date}
                              onChange={(e) => change({ date: e.target.value })}
                            />
                          </label>
                          <label>
                            {t("injuries")}
                            <input
                              maxLength={100}
                              placeholder={t("?")}
                              value={d.injuries}
                              onChange={(e) => change({ injuries: e.target.value })}
                            />
                          </label>
                        </details>
                      </>
                    )}
                    {step === "place" && (
                      <>
                        <label>
                          {t("area")}
                          <input
                            id="landmark"
                            dir="auto"
                            maxLength={160}
                            value={d.landmark}
                            onChange={(e) => change({ landmark: e.target.value, coordinates: undefined })}
                          />
                        </label>
                        <strong>{t("entrance")}</strong>
                        <small>{t("entranceNote")}</small>
                        <Choices
                          t={t}
                          items={["E", "W", "?"] as const}
                          value={d.entrance}
                          change={(entrance) => change({ entrance, coordinates: undefined })}
                        />
                        <strong>{t("crossing")}</strong>
                        <Choices
                          t={t}
                          items={["open", "closed", "?"] as const}
                          value={d.crossing}
                          change={(crossing) => change({ crossing })}
                        />
                        <label className="ax-check">
                          <input
                            type="checkbox"
                            checked={d.remote}
                            onChange={(e) => change({ remote: e.target.checked, coordinates: undefined })}
                          />
                          {t("remote")}
                        </label>
                        {d.remote && (
                          <label>
                            {t("direction")}
                            <input
                              maxLength={100}
                              value={d.direction}
                              onChange={(e) => change({ direction: e.target.value })}
                            />
                          </label>
                        )}
                        <details>
                          <summary>
                            {t("level")} · {t(d.level)}
                          </summary>
                          <Choices
                            t={t}
                            items={["above", "below", "?"] as const}
                            value={d.level}
                            change={(level) => change({ level, coordinates: undefined })}
                          />
                        </details>
                        <small>{t("note")}</small>
                        <div className="ax-row">
                          <button onClick={() => go("event")}>{t("back")}</button>
                          {!exercise && <button onClick={() => show("directory")}>{t("directory")}</button>}
                          <button className="primary" onClick={() => go("brief")}>
                            {t("inspect")} <Mark icon="next" />
                          </button>
                        </div>
                      </>
                    )}
                    {step === "brief" && (
                      <>
                        <div className="ax-row">
                          <button onClick={() => show("reading")}>{t("reading")}</button>
                          <button
                            id="snapshot"
                            onClick={() => {
                              select(keys);
                              show("snap");
                            }}
                          >
                            {t("snap")}
                          </button>
                          <button id="witness" onClick={() => show("witness")}>
                            {t("witness")}
                          </button>
                        </div>
                        {d.second && (
                          <div className="ax-accounts">
                            <div>
                              <small>{t("base")}</small>
                              <p>
                                {t(d.entrance)} · {t(d.source)}
                              </p>
                            </div>
                            <div>
                              <small>{t("second")}</small>
                              <p>
                                <bdi>{d.second.wording}</bdi> · {t(d.second.source)}
                              </p>
                            </div>
                          </div>
                        )}
                        {disputed(d) && (
                          <p className="ax-warn" role="alert">
                            {t("conflict")}
                          </p>
                        )}
                        {snap && (
                          <div className="ax-stack">
                            <div className="ax-line">
                              <strong>
                                {t("changes")} · R{snap.draft.revision}
                              </strong>
                              <button
                                onClick={() => {
                                  setPrevious(snap);
                                  setSnap(undefined);
                                }}
                              >
                                {t("clear")}
                              </button>
                            </div>
                            {!changes.length && <p>{t("same")}</p>}
                            {changes.map((k) => (
                              <div className="ax-change" key={k}>
                                <small>{t(k)}</small>
                                {snap.fields.includes(k) && <del>{baseline[k]}</del>}
                                <p>{current[k] ?? t("?")}</p>
                              </div>
                            ))}
                          </div>
                        )}
                        {previous && (
                          <button
                            onClick={() => {
                              setSnap(previous);
                              setPrevious(undefined);
                            }}
                          >
                            {t("undo")} · R{previous.draft.revision}
                          </button>
                        )}
                        <div className="ax-row">
                          <button onClick={() => go("place")}>{t("edit")}</button>
                          <button onClick={() => show("ask")}>{t("ask")}</button>
                          <button className="primary" onClick={() => go("review")}>
                            {t("review")} <Mark icon="next" />
                          </button>
                        </div>
                      </>
                    )}
                  </section>
                  <aside className="ax-stack brief-pane">
                    {overview}
                    {prior.length > 0 && (
                      <button className="text-action" id="revisions" onClick={() => show("revisions")}>
                        <Mark icon="time" />
                        {t("revisions")}
                      </button>
                    )}
                    {step === "event" && <button onClick={() => go("brief")}>{t("inspect")}</button>}

                    <button
                      className="ax-clear"
                      onClick={() => {
                        latest.current++;
                        setDraft({ ...empty(), revision: latest.current });
                        keep([]);
                        check(undefined);
                        record([]);
                        setSnap(undefined);
                        setPrevious(undefined);
                        setTrace(undefined);
                        setSample(undefined);
                        go("event");
                      }}
                    >
                      {t("clear")} · {t("brief")}
                    </button>
                  </aside>
                </div>
              )}
              {!exercise && <Numbers t={t} small />}
            </main>
          )}
          <footer>
            <span>AEGIS X · {t("human")}</span>
            {!exercise && (
              <>
                <a href="#/evaluation">{t("method")}</a>
                <a href="#/about">{t("about")}</a>
                <a target="_blank" rel="noreferrer" href="/licences/index.html">
                  {t("licences")}
                </a>
                {page === "console" && (
                  <a className="mobile-practice" href="#/demo">
                    {t("practice")}
                  </a>
                )}
                {page !== "analysis" && (
                  <button className="text-action" id="system" onClick={() => show("system")}>
                    <Mark icon="status" />
                    {t("system")}
                  </button>
                )}
              </>
            )}
          </footer>
        </div>
      )}
      {sheet && (
        <Dialog title={t(sheet === "witness" ? "private" : sheet)} close={close}>
          {sheet === "system" && !exercise && <Availability t={t} />}
          {sheet === "revisions" && (
            <div className="log">
              {archive.map(({ version, after }) => {
                const old = facts(version, t),
                  next = facts(after, t);
                return (
                  <details key={version.revision} open={after === d}>
                    <summary>
                      <bdi>
                        R{version.revision} → R{after.revision}
                      </bdi>{" "}
                      <time dir="ltr">{after.received.slice(11, 19)} UTC</time>
                    </summary>
                    {([...new Set([...Object.keys(old), ...Object.keys(next)])] as Word[])
                      .filter((k) => changed(version, after, k))
                      .map((k) => (
                        <div key={k} className="ax-change">
                          <small>{t(k)}</small>
                          <del>
                            <bdi>{old[k] ?? t("?")}</bdi>
                          </del>
                          <bdi>{next[k] ?? t("?")}</bdi>
                        </div>
                      ))}
                    <button onClick={() => restore(version)}>
                      {t("restore")} · R{version.revision}
                    </button>
                  </details>
                );
              })}
            </div>
          )}
          {sheet === "witness" && (
            <Witness
              lang={lang}
              accept={(second) => {
                change({ second, coordinates: undefined });
                close();
              }}
            />
          )}
          {sheet === "snap" && (
            <div className="ax-stack">
              {keys.map((k) => (
                <label key={k} className="ax-check">
                  <input
                    type="checkbox"
                    checked={fields.includes(k)}
                    onChange={() =>
                      select(fields.includes(k) ? fields.filter((x) => x !== k) : [...fields, k])
                    }
                  />
                  {t(k)} · {current[k]}
                </label>
              ))}
              <button
                className="primary"
                disabled={!fields.length}
                onClick={() => {
                  setPrevious(snap);
                  setSnap({ draft: d, fields });
                  close();
                }}
              >
                {t("save")}
              </button>
            </div>
          )}
          {sheet === "reading" && (
            <>
              {overview}
              <label className="ax-check">
                <input
                  type="checkbox"
                  checked={redacted}
                  onChange={(e) => {
                    window.speechSynthesis?.cancel();
                    redact(e.target.checked);
                    setCopy("");
                  }}
                />
                {t("redact")}
              </label>
              <div className="ax-row">
                <button
                  onClick={() =>
                    (navigator.clipboard?.writeText(text) ?? Promise.reject())
                      .then(() => setCopy("✓"))
                      .catch(() => setCopy(t("unavailable")))
                  }
                >
                  {t("copy")} {copy}
                </button>
                {"speechSynthesis" in window && (
                  <>
                    <button
                      onClick={() => {
                        const s = new SpeechSynthesisUtterance(text);
                        s.lang = lang;
                        s.rate = rate;
                        window.speechSynthesis.cancel();
                        window.speechSynthesis.speak(s);
                      }}
                    >
                      {t("read")}
                    </button>
                    <select
                      aria-label={t("read")}
                      value={rate}
                      onChange={(e) => speed(Number(e.target.value))}
                    >
                      {[0.7, 1, 1.2].map((r) => (
                        <option key={r} value={r}>
                          {r}×
                        </option>
                      ))}
                    </select>
                    <button onClick={() => window.speechSynthesis.cancel()}>{t("stop")}</button>
                  </>
                )}
                <button onClick={() => window.print()}>{t("print")}</button>
              </div>
              <small>
                AEGIS X · {t("human")} · <bdi dir="ltr">{d.received.slice(0, 19).replace("T", " ")} UTC</bdi>
              </small>
            </>
          )}
          {sheet === "ask" && (
            <Assistant
              close={close}
              change={change}
              prior={prior.at(-1)}
              key={lang}
              t={t}
              d={d}
              practice={exercise}
            />
          )}
          <LoadBoundary lang={lang}>
            <Suspense fallback={wait}>
              {sheet === "sample" && exercise && <Sample t={t} detections={sample} done={setSample} />}
              {sheet === "directory" && !exercise && (
                <Directory
                  request={() => requested("directory")}
                  lang={lang}
                  t={t}
                  d={d}
                  change={change}
                  operator={operator}
                />
              )}
              {(sheet === "photo" || sheet === "voice") && !exercise && (
                <Media
                  request={() => requested(sheet)}
                  kind={sheet}
                  lang={lang}
                  t={t}
                  d={d}
                  change={change}
                  close={close}
                />
              )}
            </Suspense>
          </LoadBoundary>
        </Dialog>
      )}
    </div>
  );
}

export function Journey(props: Props) {
  const exercise = props.page === "exercise";
  return (
    <>
      <div hidden={exercise}>
        <Session {...props} page={exercise ? "paused" : props.page} exercise={false} leave={() => {}} />
      </div>
      {exercise && (
        <Session
          {...props}
          exercise
          leave={() => {
            location.replace("#/");
          }}
        />
      )}
    </>
  );
}
