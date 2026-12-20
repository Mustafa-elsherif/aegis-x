import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Lang } from "./i18n";
import { LogoMark } from "./Logo";
import { getReferenceIncident, getReferenceIncidents, type ReferenceIncident } from "./api";
import { languages, words, type Translate, type Word } from "./words";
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
import { Decision, TraceTable } from "./Decision";
import { Media, Directory, Sample } from "./Inputs";
import "./journey.css";

type Props = { lang: Lang; setLang: (l: Lang) => void; page: string };
type Step = "event" | "place" | "brief" | "review";
type Sheet = "witness" | "snap" | "reading" | "ask" | "sample" | "voice" | "photo" | "directory";
type Snapshot = { draft: Draft; fields: Word[] };

export function Language({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <select
      className="ax-lang"
      aria-label="Language / اللغة"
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
  return (
    <section className={"ax-numbers" + (small ? " compact" : "")} aria-label={t("egypt")}>
      <div>
        <strong>{t("danger")}</strong>
        <div className="ax-meta">
          {t("egypt")} · {t("abroad")}
        </div>
      </div>
      <div className="ax-list">
        {egypt.services.map(([name, num, url]) => (
          <div key={num}>
            {local ? (
              <a
                href={"tel:" + num}
                onClick={() => {
                  window.speechSynthesis?.cancel();
                  setDial(true);
                }}
              >
                <bdi dir="ltr">{num}</bdi> {t(name)}
              </a>
            ) : (
              <>
                <bdi dir="ltr">{num}</bdi>
                <span>{t(name)}</span>
              </>
            )}
            <a
              className="ax-ref"
              aria-label={t("source") + " " + num}
              href={url}
              target="_blank"
              rel="noreferrer"
              title={egypt.reviewed}
            >
              ↗
            </a>
          </div>
        ))}
      </div>
      <label className="ax-check">
        <input type="checkbox" checked={local} onChange={(e) => setLocal(e.target.checked)} />
        {t("here")}
      </label>
      {dial && <p role="status">{t("phone")}</p>}
    </section>
  );
}

function Glyph({ kind }: { kind: "practice" | "review" | "event" }) {
  return (
    <svg
      width="46"
      height="46"
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {kind === "practice" ? (
        <>
          <path d="M24 4 43 14 24 24 5 14Z M5 23 24 33 43 23 M5 32 24 42 43 32" />
          <path d="m19 14 4 3 7-6" stroke="#f8b649" />
        </>
      ) : kind === "review" ? (
        <>
          <circle cx="20" cy="20" r="14" />
          <path d="m30 30 12 12" />
          <path stroke="#f8b649" d="M12 24v-5m8 5V12m8 12v-8" />
        </>
      ) : (
        <>
          <path d="M8 8h32v25H21L10 41v-8H8Z" />
          <path d="M16 17h16M16 24h10" stroke="#f8b649" />
        </>
      )}
    </svg>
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
    <div className="ax-row">
      {items.map((k) => (
        <button key={k} data-choice={k} aria-pressed={k === value} onClick={() => change(k)}>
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
    el.showModal();
    return () => {
      el.close();
      window.speechSynthesis?.cancel();
    };
  }, []);
  return (
    <dialog ref={ref} className="ax-dialog" onCancel={close} aria-label={title}>
      <div className="ax-line">
        <h2>{title}</h2>
        <button aria-label="Close / إغلاق" onClick={close}>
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
  const [active, setActive] = useState("");
  const [timeline, setTimeline] = useState<
    { time: string; fact: { en: string; ar: string }; source_url?: string; confidence?: string }[]
  >([]);
  const [trace, setTrace] = useState<Trace>();
  const [busy, setBusy] = useState(false);
  const code = lang === "ar" ? "ar" : "en";
  useEffect(() => {
    getReferenceIncidents()
      .then(setItems)
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => {
    let live = true;

    if (active)
      getReferenceIncident(active)
        .then((data) => {
          if (live) setTimeline(data.timeline as typeof timeline);
        })
        .catch(() => setFailed(true));
    return () => {
      live = false;
    };
  }, [active]);
  return (
    <div className="ax-library">
      <h1>{t("practice")}</h1>
      <p>{t("learn")}</p>
      <div className="ax-split">
        <section className="ax-panel">
          <Glyph kind="practice" />
          <h2>{t("training")}</h2>
          <p>{t("prompt")}</p>
          <button id="exercise" className="primary" onClick={start}>
            {t("start")} ↗
          </button>
        </section>
        <section className="ax-panel">
          <h2>{t("history")}</h2>
          {items.map((item) => (
            <div key={item.id}>
              <button
                disabled={busy}
                aria-expanded={item.id === active}
                className="ax-history"
                onClick={() => {
                  setTimeline([]);
                  setTrace(undefined);
                  setActive(active === item.id ? "" : item.id);
                }}
              >
                <span>{item.title[code]}</span>
                <bdi>{item.date}</bdi>
              </button>
              {active === item.id && (
                <div className="ax-stack">
                  {timeline.map((row, i) => (
                    <p key={i}>
                      <bdi>{row.time}</bdi> · {row.fact[code] ?? row.fact.en} <small>{row.confidence}</small>{" "}
                      {row.source_url && /^https?:/.test(row.source_url) && (
                        <a target="_blank" rel="noreferrer" href={row.source_url}>
                          {t("source")} ↗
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
                  {trace && <TraceTable trace={trace} t={t} />}
                </div>
              )}
            </div>
          ))}
          {failed && <p role="alert">{t("unavailable")}</p>}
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
  const [copy, setCopy] = useState("");
  const [trace, setTrace] = useState<Trace>();
  const [checked, check] = useState<Checked>();
  const [requests, record] = useState<Word[]>([]);
  const requested = (k: Word) => record((old) => (old.includes(k) ? old : [...old, k]));
  const status = requests.length ? t("requested") + " · " + requests.map(t).join(" / ") : t("draft");
  const latest = useRef(0);
  const home = page === "home";
  const operator = page === "analysis" || (step === "review" && !home);
  const change: Edit = (patch) => {
    latest.current++;
    keep((old) => [...old.slice(-18), d]);
    setTrace(undefined);
    setDraft(amend(d, patch));
  };
  const undo = () => {
    if (!prior.length) return;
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
  };
  const [lastPage, remember] = useState(page);
  if (page !== lastPage) {
    remember(page);
    show(undefined);
    if (page === "home") move("event");
  }
  const [rate, speed] = useState(1);
  const [redacted, redact] = useState(false);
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
      placeholder={t("hint")}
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
  const switcher = <Language lang={lang} setLang={setLang} />;
  if (page === "paused") return null;
  const header = (
    <header className={"ax-top" + (exercise ? " rehearsal" : "")}>
      <a className="ax-brand" href={exercise ? "#/exercise" : "#/"} dir="ltr">
        <LogoMark size={34} />
        AEGIS <b>X</b>
      </a>
      {exercise ? (
        <>
          <span className="ax-badge">{t("safe")}</span>
          <button onClick={leave}>{t("exit")}</button>
        </>
      ) : (
        <nav>
          {(["home", "practice", "review"] as const).map((key, i) => (
            <a
              key={key}
              id={"nav-" + key}
              aria-current={page === ["home", "demo", "analysis"][i] ? "page" : undefined}
              href={["#/", "#/demo", "#/analysis"][i]}
            >
              {t(key)}
            </a>
          ))}
        </nav>
      )}
      {switcher}
    </header>
  );
  const witness = sheet === "witness";
  return (
    <div className="journey">
      {!witness && (
        <div>
          {header}
          {home ? (
            <main>
              <Numbers t={t} />
              <div className="ax-home">
                <section className="ax-intro">
                  <div className="ax-kicker">
                    <Glyph kind="event" /> {t("report")}
                  </div>
                  <h1>{t("headline")}</h1>
                  <p>{t("sub")}</p>
                  {input}
                  <div className="ax-row">
                    <button id="begin" className="primary" onClick={() => go("event")}>
                      {t("report")} <span>↗</span>
                    </button>
                    <button onClick={() => go("event")}>{t("silent")}</button>
                  </div>
                  <small>{status}</small>
                </section>
                <aside className="ax-options">
                  {(["practice", "review"] as const).map((key, i) => (
                    <a key={key} href={i ? "#/analysis" : "#/demo"}>
                      <Glyph kind={key} />
                      <div>
                        <h2>{t(key)}</h2>
                        <p>{t(i ? "expert" : "learn")}</p>
                      </div>
                      <span>↗</span>
                    </a>
                  ))}
                </aside>
              </div>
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
              <div className="ax-steps">
                {(["event", "place", "brief", "review"] as const).map((key, i) => (
                  <button
                    key={key}
                    data-step={key}
                    aria-current={(operator ? key === "review" : key === step) ? "step" : undefined}
                    onClick={() => go(key)}
                  >
                    <bdi>0{i + 1}</bdi>
                    {t(key)}
                  </button>
                ))}
              </div>
              {operator ? (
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
              ) : (
                <div className="ax-split">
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
                        <div className="ax-row">
                          {exercise ? (
                            <button id="sample" onClick={() => show("sample")}>
                              {t("sample")} {sample ? "✓" : "+"}
                            </button>
                          ) : (
                            <>
                              <button onClick={() => show("voice")}>{t("voice")} +</button>
                              <button onClick={() => show("photo")}>{t("photo")} +</button>
                            </>
                          )}
                          <button className="primary" onClick={() => go("place")}>
                            {t("next")} ↗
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
                        {exercise && (
                          <div className="bridge-pick" dir="ltr">
                            <button
                              aria-pressed={d.entrance === "W"}
                              onClick={() => change({ entrance: "W" })}
                            >
                              W
                            </button>
                            <span>{t(d.crossing)}</span>
                            <button
                              aria-pressed={d.entrance === "E"}
                              onClick={() => change({ entrance: "E" })}
                            >
                              E
                            </button>
                          </div>
                        )}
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
                            {t("inspect")} ↗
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
                            {t("review")} ↗
                          </button>
                        </div>
                      </>
                    )}
                  </section>
                  <aside className="ax-stack">
                    {overview}
                    {step !== "brief" && <button onClick={() => go("brief")}>{t("inspect")}</button>}
                    {!exercise && <Numbers t={t} small />}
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
            </main>
          )}
          <footer>
            <span>AEGIS X · {t("human")}</span>
            {!exercise && (
              <>
                <a href="#/evaluation">{t("method")}</a>
                <a href="#/about">{t("about")}</a>
                <a href="/licences/index.html">Licences</a>
              </>
            )}
          </footer>
        </div>
      )}
      {sheet && (
        <Dialog title={t(sheet === "witness" ? "private" : sheet)} close={close}>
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
                    redact(e.target.checked);
                    setCopy("");
                  }}
                />
                {t("redact")}
              </label>
              <div className="ax-row">
                <button
                  onClick={() =>
                    navigator.clipboard
                      ?.writeText(text)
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
