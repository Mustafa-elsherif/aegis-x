import { useEffect, useState } from "react";
import { getAgentTrace, type Verdict } from "./api";
import { type Lang, formatNumber } from "./i18n";

interface TraceNode {
  name: string;
  start: number;
  end: number;
  status: string;
  ledger_ids: string[];
  verdicts: Verdict[];
}

interface AgentTraceViewProps {
  runId: string;
  lang: Lang;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: any;
}

export function AgentTraceView({ runId, lang, t }: AgentTraceViewProps) {
  const [nodes, setNodes] = useState<TraceNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadTrace = async () => {
      setLoading(true);
      setError(null);
      try {
        const trace = await getAgentTrace(runId);
        setNodes(trace.nodes);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    };
    loadTrace();
  }, [runId]);

  if (loading) {
    return <div className="trace-loading">{t.traceLoading}</div>;
  }

  if (error) {
    return <div className="trace-error">{t.traceError}: {error}</div>;
  }

  // Node order for display (sense → gate1 → assess → gate2 → plan → gate3 → communications)
  const nodeOrder = [
    "intake", "vision", "context", "gate1",
    "hazard", "exposure", "medical", "gate2",
    "counterfactual", "planner", "gate3", "communications"
  ];

  const orderedNodes = [...nodes].sort((a, b) => {
    const ai = nodeOrder.indexOf(a.name);
    const bi = nodeOrder.indexOf(b.name);
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  });

  const maxTime = Math.max(...nodes.map(n => n.end), 1);
  const minTime = Math.min(...nodes.map(n => n.start), maxTime);

  const getBarWidth = (start: number, end: number) => {
    if (end <= start) return 0;
    return ((end - start) / (maxTime - minTime)) * 100;
  };

  const getBarLeft = (start: number) => {
    return ((start - minTime) / (maxTime - minTime)) * 100;
  };

  const getVerdictStatus = (verdicts: Verdict[]): string => {
    if (!verdicts.length) return "waiting";
    const last = verdicts[verdicts.length - 1];
    return last.status;
  };

  return (
    <section className="agent-trace">
      <h2>{t.traceTitle}</h2>
      <p className="trace-subtitle">{t.traceSubtitle}</p>

      <div className="trace-swimlanes" role="table" aria-label={t.traceTableLabel}>
        <div className="trace-header">
          <div className="trace-col trace-col--name">{t.traceNode}</div>
          <div className="trace-col trace-col--timeline">{t.traceTimeline}</div>
        </div>

        <div className="trace-time-scale">
          <div>
            <span>{formatNumber(0, lang)}</span>
            <span>{formatNumber(maxTime - minTime, lang, 1)} {t.seconds}</span>
          </div>
        </div>

        {orderedNodes.map((node, index) => {
          const duration = node.end - node.start;
          const verdictStatus = getVerdictStatus(node.verdicts);

          return (
            <div key={node.name} className={`trace-row ${index % 2 === 0 ? "trace-row--even" : "trace-row--odd"}`}>
              <div className="trace-col trace-col--name">
                <span className={`trace-node-name trace-node--${node.status}`}>
                  {t.steps[node.name as keyof typeof t.steps] || node.name}
                </span>
                <span className="trace-duration">{formatNumber(duration, lang, 2)} {t.seconds}</span>
              </div>

              <div className="trace-col trace-col--timeline">
                <div className="trace-bar-container">
                  <div
                    className={`trace-bar trace-bar--${node.status}`}
                    style={{
                      left: `${getBarLeft(node.start)}%`,
                      width: `${getBarWidth(node.start, node.end)}%`,
                    }}
                    title={`${formatNumber(duration, lang, 2)} ${t.seconds}`}
                  />
                </div>
              </div>

              <dl className="trace-meta">
                <div>
                  <dt>{t.traceStatus}</dt>
                  <dd className={`trace-status trace-status--${node.status}`}>
                    {t.traceStatuses[node.status] || node.status}
                  </dd>
                </div>
                <div>
                  <dt>{t.traceLedger}</dt>
                  <dd>
                    {(node.ledger_ids ?? []).length > 0 ? (
                      <details className="trace-ledger-details">
                        <summary>{formatNumber(node.ledger_ids.length, lang)}</summary>
                        <ul>
                          {node.ledger_ids.map((id, i) => (
                            <li key={i} className="trace-ledger-id">{id}</li>
                          ))}
                        </ul>
                      </details>
                    ) : (
                      <span className="trace-no-verdict">{formatNumber(0, lang)}</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt>{t.traceVerdict}</dt>
                  <dd>
                    {node.verdicts.length > 0 ? (
                      <details className="trace-verdict-details">
                        <summary className={`trace-verdict-summary trace-verdict--${verdictStatus}`}>
                          {t[verdictStatus] ?? verdictStatus}
                        </summary>
                        <ul>
                          {node.verdicts.map((v, i) => (
                            <li key={i}>
                              <strong>{v.gate}:</strong> {t[v.status] ?? v.status}
                              {(v.reasons ?? []).length > 0 && (
                                <ul>
                                  {v.reasons.map((r, j) => (
                                    <li key={j}>{r}</li>
                                  ))}
                                </ul>
                              )}
                            </li>
                          ))}
                        </ul>
                      </details>
                    ) : (
                      <span className="trace-no-verdict">{t.traceNoVerdict}</span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          );
        })}

        {orderedNodes.length === 0 && (
          <div className="trace-empty">{t.traceEmpty}</div>
        )}
      </div>
    </section>
  );
}