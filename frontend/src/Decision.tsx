import { STRINGS } from "./i18n";
import { useEffect, useState, useRef } from "react";
import { ReviewDesk, type Checked } from "./Review";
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

export function TraceTable({ trace, t, lang }: { trace: Trace; t: Translate; lang: Lang }) {
  const strings = STRINGS[lang];
  const step = (id: string) =>
    (strings.steps as Record<string, string>)[id === "intake_retry" ? "intake" : id] ?? id;
  return (
    <div className="ax-stack">
      {trace.verdicts.map((v, i) => (
        <div className="ax-warn" key={i}>
          <strong>
            <bdi>Guardian</bdi> · {step(v.gate)} ·{" "}
            {v.status === "block" ? strings.block : v.status === "pass" ? strings.pass : strings.return}
          </strong>
          <p>{trace.kind === "synthetic" && v.status === "block" ? t("gate") : v.reasons.join(" · ")}</p>
        </div>
      ))}
      <div>
        {trace.nodes.map((n, i) => (
          <div className="ax-history" key={i}>
            <bdi>{step(n.name)}</bdi>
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
function Graph({
  data,
  road,
  t,
  blocked,
  route,
}: {
  blocked: string;
  route?: string[];
  data: Review;
  road: Road;
  t: Translate;
}) {
  return (
    <svg viewBox="0 0 550 310" role="img" aria-label={t("result") + " · " + t(road)} className="ax-graph">
      <defs>
        <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".9" className="graph-dot" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#dots)" />
      <path d="M245 -20Q316 130 232 330" className="graph-river" strokeWidth="68" fill="none" />
      {data.edges.map(([from, to, m]) => {
        const [x, y] = points[from],
          [a, b] = points[to],
          main = from === "W" && to === "E";
        const cut = blocked === from + to;
        const along = route?.some((a, i) => a + route[i + 1] === from + to || a + route[i + 1] === to + from);
        const color = cut
          ? "var(--zone-hot)"
          : along
            ? "var(--accent)"
            : main
              ? road === "open"
                ? "var(--status-confirmed)"
                : road === "closed"
                  ? "var(--zone-hot)"
                  : "var(--accent)"
              : "var(--stroke)";
        return (
          <g key={from + to}>
            <line
              x1={x}
              x2={a}
              y1={y}
              y2={b}
              strokeWidth={along ? 9 : 5}
              stroke={color}
              strokeDasharray={cut || (main && road !== "open") ? "9 8" : undefined}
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
            fill="var(--surface-1)"
            stroke={id === data.target ? "var(--zone-warm)" : "var(--text)"}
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
function Results({
  value,
  t,
  title,
  focus,
}: {
  focus: (nodes: string[]) => void;
  value: Outcome;
  t: Translate;
  title: string;
}) {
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
              A {s.paths.A.metres ?? "—"} m · B {s.paths.B.metres ?? "—"} m
            </small>
          </span>
          <bdi>{s.first.join(" = ") || "—"}</bdi>
        </div>
      ))}
      {value.question && <p className="reason">{t(value.question === "entrance" ? "why" : "whyRoad")}</p>}
      <details>
        <summary>{t("path")}</summary>
        {value.scenarios.map((s) => (
          <div key={s.entrance + s.crossing}>
            <strong>
              {t(s.entrance)} · {t(s.crossing)}
            </strong>
            {Object.entries(s.paths).map(([base, p]) => (
              <div key={base} className="ax-line" dir="ltr">
                <button disabled={!p.nodes.length} onClick={() => focus(p.nodes)}>
                  {p.nodes.join(" → ") || base + " ×"}
                </button>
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
  lang,
  t,
  trace,
  setTrace,
  edit,
  ask,
  directory,
  checked,
  save,
  status,
  onReview,
}: {
  status: string;
  onReview: () => void;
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
  checked?: Checked;
  save: (x: Checked) => void;
}) {
  const [data, set] = useState<Review>();
  const [attempt, retry] = useState(0);
  const [alt, simulate] = useState<Road>();
  const [view, open] = useState<"result" | "agents" | "scenario">("result");
  const [error, fail] = useState(false);
  const [busy, wait] = useState(false);
  const [edge, block] = useState("");
  const [route, highlight] = useState<{ nodes: string[]; key: string }>();
  const blocked = alt ? edge : "";
  const key = d.revision + "/" + (alt ?? "") + blocked;
  const [shown, mark] = useState(key);
  if (shown !== key) {
    mark(key);
    set(undefined);
    fail(false);
  }
  useEffect(() => {
    if (!exercise || view === "agents") return;
    const controller = new AbortController();
    post<Review>(
      "practice/review",
      { ...payload(d, alt), blocked: blocked || undefined },
      AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
    )
      .then((r) => {
        if (!controller.signal.aborted && r.revision === d.revision) set(r);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [exercise, d, alt, blocked, attempt, view]);
  const f = facts(d, t);
  const traceRequest = useRef<AbortController | null>(null);
  useEffect(() => () => traceRequest.current?.abort(), [d]);
  function agents() {
    open("agents");
    if (!trace && !busy) {
      wait(true);
      fail(false);
      const ctrl = new AbortController();
      traceRequest.current = ctrl;
      post<Trace>("practice/trace", payload(d), AbortSignal.any([ctrl.signal, AbortSignal.timeout(45000)]))
        .then((result) => {
          if (!ctrl.signal.aborted) setTrace(result);
        })
        .catch(() => {
          if (!ctrl.signal.aborted) fail(true);
        })
        .finally(() => {
          if (!ctrl.signal.aborted) wait(false);
        });
    }
  }
  const before = prior ? facts(prior, t) : undefined;
  const match = data?.alternative?.scenarios.flatMap((row) => {
    const previous = data.baseline.scenarios.filter((x) => x.entrance === row.entrance);
    if (previous.length !== 1) return [];
    return Object.keys(row.paths).flatMap((name) => {
      const from = previous[0].paths[name].metres,
        to = row.paths[name].metres;
      if (from === null || to === null || from === to) return [];
      return [
        {
          name,
          entry: row.entrance,
          delta: to - from,
          to,
          from,
          crossing: row.crossing,
          nodes: row.paths[name].nodes,
        },
      ];
    });
  });
  return (
    <div className="ax-desk" data-viewing={exercise ? view : "review"}>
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
        {before && before.place !== f.place && !disputed(d) && (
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
                    if (k === "agents") {
                      simulate(undefined);
                      block("");
                      highlight(undefined);
                      agents();
                    } else {
                      traceRequest.current?.abort();
                      wait(false);
                      fail(false);
                      open(k);
                      block("");
                      highlight(undefined);
                      simulate(k === "scenario" ? (d.crossing === "closed" ? "open" : "closed") : undefined);
                    }
                  }}
                >
                  {t(k)}
                </button>
              ))}
            </div>
            {error && (
              <div role="alert">
                {t("unavailable")}{" "}
                <button
                  onClick={() => {
                    fail(false);
                    if (view === "agents") agents();
                    else retry((i) => i + 1);
                  }}
                >
                  {t("refresh")}
                </button>
              </div>
            )}
            {!data && !error && view !== "agents" && <p role="status">{t("loadingNow")}</p>}
            {view === "agents" ? (
              trace ? (
                <TraceTable lang={lang} t={t} trace={trace} />
              ) : busy ? (
                <p role="status">{t("loadingNow")}</p>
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
                  {view === "scenario" && (
                    <label className="ax-line obstruction">
                      {t("obstruction")}{" "}
                      <select value={blocked} onChange={(e) => block(e.target.value)}>
                        <option value="">—</option>
                        {data.edges
                          .filter(([a, b]) => a + b !== "WE")
                          .map(([a, b]) => (
                            <option key={a + b} value={a + b}>
                              {a}–{b}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                  <Graph
                    route={route?.key === key ? route.nodes : undefined}
                    blocked={blocked}
                    data={data}
                    t={t}
                    road={alt ?? d.crossing}
                  />
                  {alt && !!match?.length && (
                    <details className="delta-log">
                      <summary>
                        {t("changeDistance")} · {match.length}
                      </summary>
                      {match.map((row) => (
                        <button
                          key={row.name + row.entry + row.crossing}
                          onClick={() => highlight({ nodes: row.nodes, key })}
                        >
                          <span>
                            {t(row.entry)} · {t(row.crossing)}
                          </span>
                          <bdi dir="ltr">
                            {row.name} · {row.from} → {row.to} m ({row.delta > 0 ? "+" : ""}
                            {row.delta} m)
                          </bdi>
                        </button>
                      ))}
                    </details>
                  )}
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
                    <small>{t("graphHelp")}</small>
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
            {data && view !== "agents" && (
              <>
                <Results
                  focus={(nodes) => {
                    if (alt) {
                      open("result");
                      simulate(undefined);
                      block("");
                    }
                    highlight({ key: d.revision + "/", nodes });
                  }}
                  value={data.baseline}
                  title={t("base")}
                  t={t}
                />
                {data.alternative && (
                  <Results
                    focus={(nodes) => highlight({ key, nodes })}
                    value={data.alternative}
                    title={t("scenario") + " · " + t(alt ?? "?")}
                    t={t}
                  />
                )}
                {alt && data.alternative && (
                  <small>
                    {t("crossing")} · {t(d.crossing)} → {t(alt)} {blocked && " · × " + blocked} ·{" "}
                    {data.alternative.stable === data.baseline.stable ? t("sameRank") : t("changedRank")}
                  </small>
                )}
                {data.dispute && alt && <small>{t("pending")}</small>}
                {data.baseline.question && !alt && (
                  <button className="primary" onClick={edit}>
                    {t(data.baseline.question)}
                  </button>
                )}
              </>
            )}
            {view === "agents" && (
              <>
                <h2>{t("method")}</h2>
                <p>{t("assessment")}</p>
                <small>{t("caution")}</small>
              </>
            )}
            <button onClick={ask}>{t("ask")}</button>
            <small>{t("human")}</small>
          </aside>
        </>
      ) : (
        <ReviewDesk
          status={status}
          onReview={onReview}
          d={d}
          prior={prior}
          checked={checked}
          save={save}
          ask={ask}
          directory={directory}
          edit={edit}
          t={t}
        />
      )}
    </div>
  );
}
