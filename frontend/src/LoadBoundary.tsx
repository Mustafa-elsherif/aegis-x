import { Component, type ReactNode } from "react";
import type { Lang } from "./i18n";
import { SITE } from "./site";

type Props = { lang: Lang; children: ReactNode };

/** Catches a page that fails to load or render and offers a reload instead of a blank screen. */
export class LoadBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const copy = SITE[this.props.lang].failed;
    return (
      <div className="load-failed" role="alert">
        <h1>{copy.title}</h1>
        <p>{copy.body}</p>
        <button type="button" className="site-action" onClick={() => window.location.reload()}>
          {copy.retry}
        </button>
      </div>
    );
  }
}
