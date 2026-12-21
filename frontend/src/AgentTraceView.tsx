import { words } from "./words";
import { useEffect, useState } from "react";
import { getAgentTrace, type Verdict } from "./api";
import { type ConsoleCopy } from "./consoleCopy";
import type { CallSign } from "./site";
import { type Lang, type Strings, formatNumber } from "./i18n";

interface TraceNode {
  name: string;
  start: number;
  end: number;
  status: string;
  ledger_ids: string[];
  verdicts: Verdict[];
}

interface AgentTraceViewProps {
  selected?: CallSign;
  runId: string;
  lang: Lang;
  t: Strings;
  c: ConsoleCopy;
}

// Pipeline order: sense → check 1 → assess → check 2 → plan → check 3 → communicate.
const NODE_ORDER = [
  "intake",
  "vision",
  "context",
  "gate1",
  "hazard",
  "exposure",
  "medical",
  "gate2",
  "counterfactual",
  "planner",
  "gate3",
  "communications",
];

// Which of the 11 agents runs each graph node; the three checks are the Guardian's.
const NODE_AGENT: Record<string, CallSign> = {
  intake: "AEGIS-INTAKE",
  vision: "AEGIS-VISION",
  context: "AEGIS-CONTEXT",
  hazard: "AEGIS-HAZARD",
  exposure: "AEGIS-EXPOSURE",
  medical: "AEGIS-MED",
  counterfactual: "AEGIS-WHATIF",
  planner: "AEGIS-PLAN",
  communications: "AEGIS-COMMS",
  gate1: "AEGIS-GUARDIAN",
  gate2: "AEGIS-GUARDIAN",
  gate3: "AEGIS-GUARDIAN",
};

type LoadState = "loading" | "ready" | "error";

export function AgentTraceView({ runId, lang, t, c, selected }: AgentTraceViewProps) {
  const [ledger, links] = useState<Awaited<ReturnType<typeof getAgentTrace>>["ledger_entries"]>([]);
  const [nodes, setNodes] = useState<TraceNode[]>([]);
  const [state, setState] = useState<LoadState>("loading");

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const ctrl = new AbortController();
    getAgentTrace(runId, ctrl.signal)
      .then((trace) => {
        if (!active) return;
        setNodes(trace.nodes);
        links(trace.ledger_entries);
        setState("ready");
      })
      .catch(() => {
        if (active) setState("error");
      });
    return () => {
      active = false;
      ctrl.abort();
    };
  }, [runId, attempt]);

  const retry = () => {
    setState("loading");
    setAttempt((value) => value + 1);
  };

  const header = (
    <header className="trace-head">
      <h2>{t.traceTitle}</h2>
      <p>{c.traceIntro}</p>
    </header>
  );

  if (state === "loading") {
    return (
      <section className="agent-trace" aria-busy="true">
        {header}
        <p className="visually-hidden" role="status">
          {c.traceLoading}
        </p>
        <ol className="trace-list" aria-hidden="true">
          {NODE_ORDER.map((name) => (
            <li key={name} className="trace-row trace-row--skeleton">
              <span className="trace-skeleton" />
              <span className="trace-skeleton" />
            </li>
          ))}
        </ol>
      </section>
    );
  }

  if (state === "error") {
    return (
      <section className="agent-trace">
        {header}
        <div className="trace-message" role="alert">
          <p>{c.traceError}</p>
          <button type="button" className="btn-ghost" onClick={retry}>
            {c.traceRetry}
          </button>
        </div>
      </section>
    );
  }

  const ordered = [...nodes].sort((a, b) => {
    const ai = NODE_ORDER.indexOf(a.name);
    const bi = NODE_ORDER.indexOf(b.name);
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  });
  const maxTime = Math.max(...nodes.map((n) => n.end), 1);
  const minTime = Math.min(...nodes.map((n) => n.start), maxTime);
  const span = Math.max(maxTime - minTime, 0.001);
  const steps = t.steps as Record<string, string>;

  return (
    <section className="agent-trace">
      {header}
      {selected === "AEGIS-LEDGER" && (
        <div className="node-proof">
          {ledger.map((x) => (
            <div key={x.id}>
              <bdi>{x.id}</bdi> · <bdi>{x.producer}</bdi> · {new Date(x.timestamp).toLocaleString(lang)}
            </div>
          ))}
        </div>
      )}
      {ordered.length === 0 ? (
        <p className="trace-message">{t.traceEmpty}</p>
      ) : (
        <ol className="trace-list">
          {ordered.map((node, i) => {
            const callSign = NODE_AGENT[node.name];
            const agent = callSign ? c.agents[callSign] : undefined;
            const isGate = node.name.startsWith("gate");
            const label = isGate
              ? `${agent?.[0] ?? ""} · ${steps[node.name] ?? node.name}`
              : (agent?.[0] ?? steps[node.name] ?? node.name);
            const duration = Math.max(node.end - node.start, 0);
            const verdict = node.verdicts.at(-1)?.status;
            return (
              <li
                data-focus={callSign === selected}
                key={node.name + i}
                className={`trace-row trace-row--${node.status}`}
              >
                <span className="trace-name" title={agent?.[1]}>
                  {label}
                </span>
                <span className="trace-track" aria-hidden="true">
                  <span
                    className="trace-bar"
                    style={{
                      insetInlineStart: `${((node.start - minTime) / span) * 100}%`,
                      width: `max(${(duration / span) * 100}%, 4px)`,
                    }}
                  />
                </span>
                <span className="trace-duration">
                  {duration < 1
                    ? `${formatNumber(Math.max(1, Math.round(duration * 1000)), lang)} ${c.traceMs}`
                    : `${formatNumber(duration, lang, 1)} ${c.traceSeconds}`}
                </span>
                {isGate && verdict ? (
                  <span className={`trace-verdict trace-verdict--${verdict}`}>
                    {(t as unknown as Record<string, string>)[verdict] ?? verdict}
                  </span>
                ) : (
                  <span />
                )}
                {!!node.ledger_ids.length && (
                  <details className="node-proof" open={callSign === selected}>
                    <summary>
                      {words(lang)("evidence")} · {node.ledger_ids.length}
                    </summary>
                    {node.ledger_ids.map((id) => {
                      const entry = ledger.find((e) => e.id === id);
                      return (
                        <div key={id}>
                          <bdi>{id}</bdi>
                          {entry && (
                            <>
                              {" "}
                              · <bdi>{entry.producer}</bdi> ·{" "}
                              <time dateTime={entry.timestamp}>
                                {new Date(entry.timestamp).toLocaleString(lang)}
                              </time>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </details>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
