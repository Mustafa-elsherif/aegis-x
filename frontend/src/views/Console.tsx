import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  type ChatMessage,
  type Decision,
  type DecisionRecord,
  type Fact,
  type LatLon,
  type NodeName,
  getAgentTrace,
  postDecision,
  sendChatMessage,
  startIncident,
} from "../api";
import { formatNumber } from "../i18n";
import { MapView } from "../MapView";
import { useShell } from "../shell";
import { State, useLoad } from "../ui";

const GROUPS: { key: "sense" | "assess" | "decide" | "act" | "supervising"; nodes: NodeName[] }[] = [
  { key: "sense", nodes: ["intake", "vision", "context"] },
  { key: "assess", nodes: ["hazard", "exposure", "medical"] },
  { key: "decide", nodes: ["counterfactual", "planner"] },
  { key: "act", nodes: ["communications"] },
  { key: "supervising", nodes: ["gate1", "gate2", "gate3"] },
];

const FACT_FIELDS = [
  "place",
  "incident_class",
  "substance",
  "un_number",
  "quantity_m3",
  "quantity_kg",
  "casualties_reported",
  "vehicles_involved",
  "time_reported",
] as const;

function show(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function Agents() {
  const { t, s, run } = useShell();
  return (
    <section className="panel agents" aria-labelledby="agents-title">
      <h2 id="agents-title">{t.agents}</h2>
      {GROUPS.map((g) => (
        <div key={g.key} className="agent-group">
          <h3 className="kicker">{t[g.key]}</h3>
          <ol className="plain">
            {g.nodes.map((n) => {
              const status = run.nodes[n] ?? "waiting";
              return (
                <li key={n} className={`agent agent-${status}`}>
                  <span className="dot" aria-hidden="true" />
                  <span>{s.steps[n]}</span>
                  <span className="muted small">{t.phase[status as keyof typeof t.phase] ?? status}</span>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
      {run.state.verdicts.length > 0 && (
        <ul className="plain verdicts">
          {run.state.verdicts.map((v, i) => (
            <li key={`${v.gate}-${i}`} className={`verdict verdict-${v.status}`}>
              <strong>{s.steps[v.gate as NodeName] ?? v.gate}</strong> {v.status}
              {v.reasons.length > 0 && <span className="muted"> · {v.reasons.join("; ")}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Facts() {
  const { t, s, run } = useShell();
  const record = run.state.record;
  if (!record) return <State kind="empty">{t.noFacts}</State>;
  return (
    <dl className="facts">
      {FACT_FIELDS.map((f) => {
        const fact = record[f] as Fact<unknown> | undefined;
        if (!fact) return null;
        return (
          <div key={f} className="fact">
            <dt>{s.fields[f as keyof typeof s.fields] ?? f}</dt>
            <dd>
              <span className="num">{show(fact.planning_value ?? fact.value)}</span>{" "}
              <span className={`chip chip-${fact.status}`}>{s.status[fact.status]}</span>
              {fact.ask_commander && <span className="muted small"> · {s.askCommander}</span>}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function Plan() {
  const { t, s, run, lang } = useShell();
  const st = run.state;
  const zones = st.exposure?.zones ?? [];
  if (!st.hazard && !st.medical) return null;
  return (
    <section className="panel" aria-labelledby="plan-title">
      <h2 id="plan-title">{t.plan}</h2>
      {zones.length > 0 && (
        <table className="table">
          <thead>
            <tr>
              <th>{s.zones}</th>
              <th>{s.people}</th>
            </tr>
          </thead>
          <tbody>
            {zones.map((z, i) => (
              <tr key={i}>
                <td>
                  <span className={`swatch swatch-${z.kind === "advisory" ? "advisory" : z.level}`} />{" "}
                  {z.kind === "advisory" ? s.advisory : s.cordon} · {z.model}
                </td>
                <td className="num">
                  {formatNumber(z.population_low, lang)}–{formatNumber(z.population_high, lang)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {st.medical && (
        <ul className="plain">
          {st.medical.assignments.map((a) => (
            <li key={a.hospital_id}>
              {a.name} · <span className="num">{formatNumber(a.patients, lang)}</span> ·{" "}
              <span className="num">{formatNumber(a.travel_time_s / 60, lang)}</span> min
              {a.burn_capable && <span className="chip chip-confirmed">burn</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DecisionPanel() {
  const { t, runId, run } = useShell();
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState<DecisionRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ready = run.phase === "done" || run.phase === "blocked";
  if (!runId) return null;
  const send = async (decision: Decision) => {
    setError(null);
    try {
      setSaved(await postDecision(runId, { decision, note: note.trim() || undefined }));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };
  return (
    <section className="panel decision" aria-labelledby="decision-title">
      <h2 id="decision-title">{t.decisionTitle}</h2>
      <p className="muted">{ready ? t.decisionHint : t.decisionWaiting}</p>
      <label className="field">
        <span>{t.decisionNote}</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} disabled={!ready} />
      </label>
      <div className="row">
        <button type="button" className="btn btn-accent" disabled={!ready} onClick={() => send("approve")}>
          {t.approve}
        </button>
        <button type="button" className="btn" disabled={!ready} onClick={() => send("edit")}>
          {t.edit}
        </button>
        <button type="button" className="btn btn-danger" disabled={!ready} onClick={() => send("reject")}>
          {t.reject}
        </button>
      </div>
      {saved && (
        <p role="status" className="ok">
          {t.decisionSaved} <span className="num">{saved.ledger_id}</span>
        </p>
      )}
      {error && <State kind="error">{error}</State>}
    </section>
  );
}

function ReportForm({ pin }: { pin: LatLon | null }) {
  const { t, lang, online, setRunId } = useShell();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const id = await startIncident({
        reports: [{ text: text.trim(), lang, lat: pin?.lat ?? null, lon: pin?.lon ?? null }],
        mode: "live",
      });
      setRunId(id);
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="panel report" onSubmit={submit}>
      <label className="field">
        <span>{t.report}</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} disabled={!online || busy} />
      </label>
      {pin && (
        <p className="muted small num">
          {pin.lat.toFixed(4)}, {pin.lon.toFixed(4)}
        </p>
      )}
      <button type="submit" className="btn btn-accent" disabled={!online || busy || !text.trim()}>
        {busy ? t.loading : t.askSend}
      </button>
      {!online && <State kind="offline" />}
      {error && <State kind="error">{error}</State>}
    </form>
  );
}

function Chat() {
  const { t, lang, runId, run } = useShell();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLLIElement>(null);
  useEffect(() => end.current?.scrollIntoView({ block: "nearest" }), [messages]);
  if (!runId || run.phase === "idle") return null;
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const next: ChatMessage[] = [...messages, { role: "user", content: text.trim(), lang }];
    setMessages(next);
    setText("");
    setBusy(true);
    setError(null);
    try {
      const r = await sendChatMessage(runId, next, lang);
      setMessages([...next, { role: "assistant", content: r.response, sources: r.sources }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="panel chat" aria-labelledby="chat-title">
      <h2 id="chat-title">{t.chat}</h2>
      {messages.length === 0 && <p className="muted">{t.chatEmpty}</p>}
      <ul className="plain messages" aria-live="polite">
        {messages.map((m, i) => (
          <li key={i} className={`msg msg-${m.role}`} ref={i === messages.length - 1 ? end : undefined}>
            <p>{m.content}</p>
            {m.sources && m.sources.length > 0 && <p className="muted small num">{m.sources.join(" · ")}</p>}
          </li>
        ))}
      </ul>
      <form className="row" onSubmit={send}>
        <label className="visually-hidden" htmlFor="chat-input">
          {t.chat}
        </label>
        <input id="chat-input" value={text} onChange={(e) => setText(e.target.value)} disabled={busy} />
        <button type="submit" className="btn" disabled={busy || !text.trim()}>
          {busy ? t.loading : t.chatSend}
        </button>
      </form>
      {error && <State kind="error">{error}</State>}
    </section>
  );
}

function Trace() {
  const { t, runId, run } = useShell();
  const done = run.phase === "done" || run.phase === "blocked" || run.phase === "failed";
  const trace = useLoad(runId && done ? () => getAgentTrace(runId) : null, [runId, done]);
  if (!runId || !done) return null;
  return (
    <details className="panel trace">
      <summary>{t.trace}</summary>
      {trace.loading && <State kind="loading" />}
      {trace.error && (
        <State kind="error" onRetry={trace.retry}>
          {trace.error}
        </State>
      )}
      {trace.data && trace.data.ledger_entries.length === 0 && <State kind="empty">{t.traceEmpty}</State>}
      {trace.data && trace.data.ledger_entries.length > 0 && (
        <>
          <p className="muted">
            {t.ledgerEntries}: <span className="num">{trace.data.ledger_entries.length}</span>
          </p>
          <ol className="plain ledger">
            {trace.data.ledger_entries.map((e) => (
              <li key={e.id}>
                <span className="num muted">{e.id}</span> {e.producer} · {e.type}
              </li>
            ))}
          </ol>
        </>
      )}
    </details>
  );
}

export function Console() {
  const { t, s, run } = useShell();
  const [picked, setPicked] = useState<LatLon | null>(null);
  const st = run.state;
  const located = st.record?.location?.planning_value as LatLon | null | undefined;
  const pin = picked ?? located ?? null;
  return (
    <div className="console">
      <div className="console-map">
        <MapView
          pin={pin}
          zones={st.hazard?.zones ?? []}
          hospitals={st.medical?.assignments ?? []}
          onPick={setPicked}
          label={t.nav.console}
        />
        <p className={`phase-chip phase-${run.phase}`} role="status">
          {t.phase[run.phase]}
        </p>
      </div>
      <aside className="console-rail" aria-label={t.sheet}>
        <ReportForm pin={pin} />
        <section className="panel" aria-labelledby="facts-title">
          <h2 id="facts-title">{s.record}</h2>
          <Facts />
        </section>
        <Agents />
        <Plan />
        <DecisionPanel />
        <Chat />
        <Trace />
      </aside>
    </div>
  );
}
