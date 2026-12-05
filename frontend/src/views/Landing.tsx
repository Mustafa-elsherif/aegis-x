import { useEffect, useState, type FormEvent } from "react";
import { getReferenceIncidents, startIncident } from "../api";
import { go, href, pick, useShell } from "../shell";
import { State, useLoad } from "../ui";
import { SUPERVISOR, TEAM } from "./About";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Opening line that types in once, unless the visitor prefers reduced motion. */
function Attract({ line, skip }: { line: string; skip: string }) {
  const [shown, setShown] = useState(() => (reduced() ? line.length : 0));
  useEffect(() => {
    if (shown >= line.length) return;
    const id = window.setTimeout(() => setShown((n) => n + 1), 38);
    return () => window.clearTimeout(id);
  }, [shown, line]);
  return (
    <p className="attract" aria-label={line}>
      <span aria-hidden="true">{line.slice(0, shown)}</span>
      {shown < line.length && (
        <button type="button" className="link quiet" onClick={() => setShown(line.length)}>
          {skip}
        </button>
      )}
    </p>
  );
}

export function Landing() {
  const { t, s, lang, setRunId, online } = useShell();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const refs = useLoad(online ? getReferenceIncidents : null, [online]);

  const ask = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const id = await startIncident({
        reports: [{ text: text.trim(), lang, lat: null, lon: null }],
        mode: "live",
      });
      setRunId(id);
      go("console");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="landing">
      <section className="hero">
        <Attract line={t.attractLine} skip={t.attractSkip} />
        <h1>{t.heroTitle}</h1>
        <p className="lede">{t.heroBody}</p>
        <form className="ask" onSubmit={ask}>
          <label className="visually-hidden" htmlFor="ask">
            {t.askPlaceholder}
          </label>
          <input
            id="ask"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.askPlaceholder}
            disabled={busy || !online}
          />
          <button type="submit" className="btn btn-accent" disabled={busy || !online || !text.trim()}>
            {busy ? t.loading : t.askSend}
          </button>
        </form>
        {!online && <State kind="offline" />}
        {error && <State kind="error">{error}</State>}
      </section>

      <section className="warraq">
        <p className="kicker">{t.warraqKicker}</p>
        <h2>{t.warraqTitle}</h2>
        <p>{t.warraqBody}</p>
        <a className="btn btn-accent" href={`${href("replay")}?id=warraq-2026`}>
          {t.warraqCta}
        </a>
      </section>

      <section className="references" aria-labelledby="ref-title">
        <h2 id="ref-title">{t.referenceTitle}</h2>
        {refs.loading && <State kind="loading" />}
        {refs.error && (
          <State kind="error" onRetry={refs.retry}>
            {refs.error}
          </State>
        )}
        {refs.data && refs.data.length === 0 && <State kind="empty">{t.referenceEmpty}</State>}
        {refs.data && refs.data.length > 0 && (
          <ul className="carousel">
            {refs.data.map((r) => (
              <li key={r.id} className="card">
                <p className="muted num">{r.date}</p>
                <h3>{pick(r.title, lang)}</h3>
                <p className="muted">{s.classes[r.class as keyof typeof s.classes] ?? r.class}</p>
                {r.location.description && <p>{pick(r.location.description, lang)}</p>}
                <a className="link" href={`${href("replay")}?id=${r.id}`}>
                  {t.nav.replay}
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="paper" aria-labelledby="paper-title">
        <h2 id="paper-title">{t.paperTitle}</h2>
        <div className="masonry">
          {t.paper.map((p) => (
            <article key={p.title}>
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="site-footer">
        <p>
          <span className="muted">{t.footerTeam}</span> {TEAM.join(" · ")}
        </p>
        <p>
          <span className="muted">{t.footerSupervisor}</span> {pick(SUPERVISOR, lang)}
        </p>
        <p>{t.footerEvent}</p>
        <p className="muted">{t.footerHonest}</p>
      </footer>
    </div>
  );
}
