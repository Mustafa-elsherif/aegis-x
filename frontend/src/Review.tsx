import { useEffect, useRef, useState } from "react";
import { changed, disputed, facts, post, redacted, type Draft } from "./report";
import type { Translate, Word } from "./words";
type Fact = {
  id: string;
  field: Word;
  producer: string;
  version: number;
  age_seconds: number;
  expires: string;
  source: Word;
  status: Word;
  observed?: string;
  received: string;
};
type Assessment = {
  revision: number;
  issued: string;
  evidence: Fact[];
  outputs: { product: Word; depends_on: string[]; changed: Word[]; review: Word[] }[];
};
export type Checked = { draft: Draft; result: Assessment; previous?: Draft };
type Props = {
  status: string;
  onReview: () => void;
  d: Draft;
  prior?: Draft;
  t: Translate;
  checked?: Checked;
  save: (x: Checked) => void;
  directory: () => void;
  ask: () => void;
  edit: () => void;
};
export function ReviewDesk({ status, onReview, d, prior, t, checked, save, directory, ask, edit }: Props) {
  const [busy, wait] = useState(false),
    [error, fail] = useState(false);
  const [expanded, select] = useState<Word>();
  const [now, clock] = useState(Date.now);
  const controller = useRef<AbortController | undefined>(undefined);
  useEffect(() => {
    const id = setInterval(() => clock(Date.now()), 10000);
    return () => {
      clearInterval(id);
      controller.current?.abort();
      wait(false);
    };
  }, [d]);
  const result = checked?.draft === d ? checked.result : undefined;
  const old = checked && checked.draft !== d ? checked.draft : (checked?.previous ?? prior);
  const f = facts(d, t);
  const before = old && facts(old, t);
  const diff = (Object.keys(f) as Word[]).filter((k) => old && changed(old, d, k));
  async function review() {
    const c = new AbortController();
    controller.current?.abort();
    controller.current = c;
    wait(true);
    fail(false);
    try {
      onReview();
      const r = await post<Assessment>(
        "review",
        { current: redacted(d), previous: old && redacted(old) },
        AbortSignal.any([c.signal, AbortSignal.timeout(8000)]),
      );
      if (!c.signal.aborted && r.revision === d.revision) {
        clock(Date.now());
        save({ draft: d, result: r, previous: old });
      }
    } catch {
      if (!c.signal.aborted) fail(true);
    } finally {
      if (!c.signal.aborted) wait(false);
    }
  }
  const state = (e: Fact) => (e.status !== "unknown" && Date.parse(e.expires) <= now ? "expired" : e.status);
  const summary =
    result &&
    [
      "AEGIS X · " + t("handover") + " · R" + result.revision,
      result.issued,
      t("snapshotNote"),
      t("human"),
      ...result.outputs.map(
        (o) =>
          t(o.product) +
          " · " +
          (o.changed.length ? t("modified") + " " + o.changed.map(t).join(", ") : t("same")) +
          " · " +
          o.depends_on.join(" "),
      ),
      ...result.evidence.map((e) =>
        [e.id, t(e.field), e.producer, t(state(e)), t("recheck"), e.expires].join(" · "),
      ),
    ].join("\n");
  return (
    <>
      <section className="ax-panel ax-stack">
        <h2>{t("handover")}</h2>
        {!d.revision || !d.received ? (
          <>
            <p>{t("expert")}</p>
            <button className="primary" onClick={edit}>
              {t("edit")}
            </button>
          </>
        ) : (
          <>
            {disputed(d) && <strong className="ax-warn">{t("pending")}</strong>}
            {checked && !result && (
              <p className="ax-warn">
                R{checked.result.revision} · {t("superseded")}
              </p>
            )}
            {before && !!diff.length && (
              <div className="ax-change">
                <small>
                  R{old?.revision} → R{d.revision}
                </small>
                {diff.map((k) => (
                  <p key={k}>
                    <strong>{t(k)}</strong>
                    <del>{before[k] || t("?")}</del>
                    {f[k] || t("?")}
                  </p>
                ))}
              </div>
            )}
            <small>{t("minimal")}</small>
            <button data-check="revision" className="primary" disabled={busy} onClick={review}>
              {busy ? "…" : t("check")}
            </button>
            {error && <p role="alert">{t("unavailable")}</p>}
            {result && (
              <>
                {result.outputs.map((o) => {
                  const basis = result.evidence.filter((e) => o.depends_on.includes(e.id));
                  const needs = [
                    ...new Set([
                      ...o.review,
                      ...basis.filter((e) => state(e) === "expired").map((e) => e.field),
                    ]),
                  ];
                  return (
                    <div key={o.product} className="ax-basis">
                      <button
                        aria-expanded={expanded === o.product}
                        onClick={() => select(expanded === o.product ? undefined : o.product)}
                      >
                        <b>{t(o.product)}</b>{" "}
                        <span>
                          {o.changed.length ? t("modified") : t("same")} {expanded === o.product ? "−" : "+"}
                        </span>
                      </button>
                      {needs.length > 0 && (
                        <p>
                          {t("reviewing")} · {needs.map(t).join(" · ")}
                        </p>
                      )}
                      {expanded === o.product && (
                        <>
                          {basis.map((e) => (
                            <div className="ax-proof" key={e.id}>
                              <strong>
                                {t(e.field)} · R{e.version}
                              </strong>
                              <p>{f[e.field] ?? t("?")}</p>
                              <small>
                                <bdi>
                                  {e.producer} · {e.id}
                                </bdi>
                                <br />
                                {t(state(e))} · {t(e.source)} ·{" "}
                                {Math.max(
                                  0,
                                  Math.floor((now - Date.parse(e.observed ?? e.received)) / 60000),
                                )}{" "}
                                min
                                <br />
                                {t("recheck")} · <bdi>{e.expires.slice(11, 19)} UTC</bdi>
                              </small>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  );
                })}
                <small>
                  {t("marked")} · {t("receiptRule")}
                </small>
                <details>
                  <summary>
                    {t("redact")} · R{result.revision}
                  </summary>
                  <p style={{ whiteSpace: "pre-line" }}>{summary}</p>
                  <a
                    download={"AEGIS-X-R" + result.revision + ".txt"}
                    href={"data:text/plain;charset=utf-8," + encodeURIComponent(summary!)}
                  >
                    {t("save")}
                  </a>
                </details>
              </>
            )}
          </>
        )}
      </section>
      <aside className="ax-panel ax-stack">
        <h2>{t("place")}</h2>
        <p>{f.place}</p>
        <button onClick={directory}>{t("directory")}</button>
        <button onClick={ask}>{t("ask")}</button>
        <small>{status}</small>
        <a className="primary" href="#/console/model">
          {t("model")} ↗
        </a>
        <small>{t("separate")}</small>
        <a href="#/demo">{t("practice")} ↗</a>
      </aside>
    </>
  );
}
