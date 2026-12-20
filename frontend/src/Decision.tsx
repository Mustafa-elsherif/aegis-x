import { useEffect, useState } from "react";
import type { Lang } from "./i18n";
import {
  disputed,
  facts,
  payload,
  post,
  type Draft,
  type Outcome,
  type Review,
  type Road,
  type Trace,
} from "./report";
import type { Translate } from "./words";

export function TraceTable({ trace, t }: { trace: Trace; t: Translate }) {
  return (
    <div className="ax-stack">
      {trace.verdicts.map((v, i) => (
        <div className="ax-warn" key={i}>
          <strong dir="ltr">
            Guardian · {v.gate} · {v.status}
          </strong>
          <p>{trace.kind === "synthetic" && v.status === "block" ? t("gate") : v.reasons.join(" · ")}</p>
        </div>
      ))}
      <div>
        {trace.nodes.map((n, i) => (
          <div className="ax-history" key={i}>
            <bdi>{n.name}</bdi>
            <bdi>{Math.round(n.seconds * 1000)} ms</bdi>
          </div>
        ))}
      </div>
      <details>
        <summary>
          {t("evidence")} · {trace.ledger.length}
        </summary>
        {trace.ledger.map((e) => (
          <p key={e.id}>
            <bdi>
              {e.producer} · {e.id}
            </bdi>
          </p>
        ))}
      </details>
    </div>
  );
}

const points: Record<string, [number, number]> = {
  A: [48, 110],
  W: [176, 110],
  E: [340, 110],
  S: [176, 248],
  T: [340, 248],
  B: [498, 176],
};
function Graph({ data, road, t }: { data: Review; road: Road; t: Translate }) {
  return (
    <svg viewBox="0 0 550 310" role="img" aria-label={t("result") + " · " + t(road)} className="ax-graph">
      <defs>
        <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".9" fill="#5a544b" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#dots)" />
      <path d="M245 -20Q316 130 232 330" stroke="#244551" strokeWidth="68" fill="none" />
      {data.edges.map(([from, to, m]) => {
        const [x, y] = points[from],
          [a, b] = points[to],
          main = from === "W" && to === "E";
        const color = main
          ? road === "open"
            ? "#73ddbd"
            : road === "closed"
              ? "#ff967b"
              : "#ffd081"
          : "#998d7a";
        return (
          <g key={from + to}>
            <line
              x1={x}
              x2={a}
              y1={y}
              y2={b}
              strokeWidth="5"
              stroke={color}
              strokeDasharray={main && road !== "open" ? "9 8" : undefined}
            />
            <text x={(x + a) / 2 + (x === a ? 34 : 0)} y={(y + b) / 2 + (x === a ? 6 : -12)}>
              {m}
            </text>
          </g>
        );
      })}
      {Object.entries(points).map(([id, [x, y]]) => (
        <g key={id}>
          <circle
            cx={x}
            cy={y}
            r="22"
            fill="#201f1b"
            stroke={id === data.target ? "#ffc562" : "#eee5d5"}
            strokeWidth="3"
          />
          <text x={x} y={y + 7}>
            {id}
          </text>
        </g>
      ))}
      <text x="258" y="50">
        {t(road)}
      </text>
    </svg>
  );
}
function Results({ value, t, title }: { value: Outcome; t: Translate; title: string }) {
  return (
    <div className="ax-result">
      <small>{title}</small>
      <h3>{value.stable ? t("stable") + " " + value.stable : t("split")}</h3>
      {value.scenarios.map((s) => (
        <div key={s.entrance + s.crossing} className="ax-history">
          <span>
            {t(s.entrance)} · {t(s.crossing)}
            <br />
            <small dir="ltr">
              A {s.paths.A.metres} m · B {s.paths.B.metres} m
            </small>
          </span>
          <bdi>{s.first.join(" = ") || "—"}</bdi>
        </div>
      ))}
      {value.question && <p>{t(value.question === "entrance" ? "why" : "whyRoad")}</p>}
      <details>
        <summary>{t("path")}</summary>
        {value.scenarios.map((s) => (
          <div key={s.entrance + s.crossing}>
            <strong>
              {t(s.entrance)} · {t(s.crossing)}
            </strong>
            {Object.entries(s.paths).map(([base, p]) => (
              <div key={base} className="ax-line" dir="ltr">
                <span>{p.nodes.join(" → ")}</span>
                <strong>{p.metres ?? "—"} m</strong>
              </div>
            ))}
          </div>
        ))}
      </details>
    </div>
  );
}

export function Decision({
  d,
  prior,
  exercise,
  t,
  trace,
  setTrace,
  edit,
  ask,
  directory,
}: {
  d: Draft;
  prior?: Draft;
  exercise: boolean;
  t: Translate;
  lang: Lang;
  trace?: Trace;
  setTrace: (x: Trace) => void;
  edit: () => void;
  ask: () => void;
  directory: () => void;
}) {
  const [data, set] = useState<Review>();
  const [alt, simulate] = useState<Road>();
  const [view, open] = useState<"result" | "agents" | "scenario">("result");
  const [error, fail] = useState(false);
  const [busy, wait] = useState(false);
  const key = d.revision + "/" + (alt ?? "");
  const [shown, mark] = useState(key);
  if (shown !== key) {
    mark(key);
    set(undefined);
    fail(false);
  }
  useEffect(() => {
    if (!exercise) return;
    const controller = new AbortController();
    post<Review>(
      "practice/review",
      payload(d, alt),
      AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
    )
      .then((r) => {
        if (!controller.signal.aborted && r.revision === d.revision) set(r);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [exercise, d, alt]);
  const f = facts(d, t);
  function agents() {
    open("agents");
    if (!trace && !busy) {
      wait(true);
      fail(false);
      post<Trace>("practice/trace", payload(d))
        .then(setTrace)
        .catch(() => fail(true))
        .finally(() => wait(false));
    }
  }
  const before = prior ? facts(prior, t) : undefined;
  return (
    <div className="ax-desk">
      <section className="ax-panel ax-stack">
        <div className="ax-line">
          <h2>{t("evidence")}</h2>
          <small>R{d.revision}</small>
        </div>
        {disputed(d) && <p className="ax-warn">{t("conflict")}</p>}
        <div>
          <small>{t("event")}</small>
          <p>{f.event}</p>
        </div>
        {d.received && <small dir="ltr">{d.received.slice(0, 19).replace("T", " ")} UTC</small>}
        <div>
          <small>
            {t("source")} 01 · {t(d.source)}
          </small>
          <p>
            {t(d.entrance)}
            {d.landmark && " · " + d.landmark}
          </p>
        </div>
        {d.second && (
          <div>
            <small>
              {t("source")} 02 · {t(d.second.source)}
            </small>
            <p>
              <bdi>{d.second.wording}</bdi>
            </p>
            <small>{t("independent")}</small>
          </div>
        )}
        {d.image && (
          <p>
            {t("photoResult")} · {f.photoResult}
          </p>
        )}
        <div>
          <small>{t("crossing")}</small>
          <p>{t(d.crossing)}</p>
        </div>
        {before && before.place !== f.place && (
          <div className="ax-change">
            <del>{before.place}</del>
            <p>{f.place}</p>
          </div>
        )}
        <button onClick={edit}>{t("edit")}</button>
      </section>
      {exercise ? (
        <>
          <section className="ax-panel ax-stack">
            <div className="ax-row">
              {(["result", "agents", "scenario"] as const).map((k) => (
                <button
                  key={k}
                  data-view={k}
                  aria-pressed={view === k}
                  onClick={() => {
                    if (k === "agents") agents();
                    else {
                      open(k);
                      simulate(k === "scenario" ? (d.crossing === "closed" ? "open" : "closed") : undefined);
                    }
                  }}
                >
                  {t(k)}
                </button>
              ))}
            </div>
            {error && <p role="alert">{t("unavailable")}</p>}
            {view === "agents" ? (
              trace ? (
                <TraceTable t={t} trace={trace} />
              ) : busy ? (
                "…"
              ) : null
            ) : (
              data && (
                <>
                  {view === "scenario" && (
                    <div className="ax-row">
                      <strong>{t("crossing")}</strong>
                      {(["open", "closed", "?"] as const).map((k) => (
                        <button key={k} aria-pressed={alt === k} onClick={() => simulate(k)}>
                          {t(k)}
                        </button>
                      ))}
                    </div>
                  )}
                  <Graph data={data} t={t} road={alt ?? d.crossing} />
                  <small>{t("caution")}</small>
                  {view === "scenario" && (
                    <button
                      className="primary"
                      onClick={() => {
                        open("result");
                        simulate(undefined);
                      }}
                    >
                      {t("reset")}
                    </button>
                  )}
                  <details>
                    <summary>{t("source")} · Dijkstra / bridge-1</summary>
                    {data.ledger.map((e) => (
                      <p key={e.id}>
                        <bdi>
                          {e.producer} · {e.id} · {e.at.slice(11, 19)} UTC
                        </bdi>
                      </p>
                    ))}
                    {data.baseline.question && (
                      <p dir="ltr">
                        E/W · {data.baseline.separated.entrance} / W–E · {data.baseline.separated.crossing}
                      </p>
                    )}
                  </details>
                </>
              )
            )}
          </section>
          <aside className="ax-panel ax-stack">
            {data && (
              <>
                <Results value={data.baseline} title={t("base")} t={t} />
                {data.alternative && (
                  <Results value={data.alternative} title={t("scenario") + " · " + t(alt ?? "?")} t={t} />
                )}
                {data.dispute && alt && <small>{t("pending")}</small>}
                {data.baseline.question && !alt && (
                  <button className="primary" onClick={edit}>
                    {t(data.baseline.question)}
                  </button>
                )}
              </>
            )}
            <button onClick={ask}>{t("ask")}</button>
            <small>{t("human")}</small>
          </aside>
        </>
      ) : (
        <section className="ax-panel ax-stack ax-wide">
          <h1>{t("review")}</h1>
          <p>{t("expert")}</p>
          <p>{f.place}</p>
          <p>{t("draft")}</p>
          <div className="ax-row">
            <button onClick={directory}>{t("directory")}</button>
            <button onClick={ask}>{t("ask")}</button>
          </div>
          <a className="primary" href="#/console/model">
            {t("model")} ↗
          </a>
          <small>{t("separate")}</small>
          <a href="#/demo">{t("practice")} ↗</a>
        </section>
      )}
    </div>
  );
}
