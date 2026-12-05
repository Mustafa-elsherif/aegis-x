import type { ReactNode } from "react";
import { useShell } from "./shell";

type Kind = "loading" | "empty" | "error" | "offline";

/** One honest state block for loading, empty, error and offline screens. */
export function State({
  kind,
  children,
  onRetry,
}: {
  kind: Kind;
  children?: ReactNode;
  onRetry?: () => void;
}) {
  const { t } = useShell();
  const text = kind === "loading" ? t.loading : kind === "offline" ? t.offline : children;
  return (
    <div className={`state state-${kind}`} role={kind === "error" ? "alert" : "status"}>
      {kind === "loading" && <span className="spinner" aria-hidden="true" />}
      <p>{kind === "error" || kind === "empty" ? children : text}</p>
      {onRetry && (kind === "error" || kind === "offline") && (
        <button type="button" className="btn" onClick={onRetry}>
          {t.retry}
        </button>
      )}
    </div>
  );
}

export function NoRun() {
  const { t } = useShell();
  return (
    <div className="state state-empty" role="status">
      <p>{t.noRun}</p>
      <a className="btn btn-accent" href="#/console">
        {t.openConsole}
      </a>
    </div>
  );
}

export function PageHead({ title, intro }: { title: string; intro: string }) {
  return (
    <header className="page-head">
      <h1>{title}</h1>
      <p>{intro}</p>
    </header>
  );
}

/** Loads data once per key and exposes loading, error and retry. */
export { useLoad } from "./useLoad";
