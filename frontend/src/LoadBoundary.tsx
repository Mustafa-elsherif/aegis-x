import { Component, type ReactNode } from "react";
import type { Lang } from "./i18n";
import { words } from "./words";

type Props = { lang: Lang; children: ReactNode };

/** Catches a page that fails to load or render and offers a reload instead of a blank screen. */
export class LoadBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const t = words(this.props.lang);
    return (
      <div className="load-failed" role="alert">
        <h1>{t("unavailable")}</h1>
        <a href="#/">{t("home")}</a>
        <button type="button" className="site-action" onClick={() => window.location.reload()}>
          {t("refresh")}
        </button>
      </div>
    );
  }
}
