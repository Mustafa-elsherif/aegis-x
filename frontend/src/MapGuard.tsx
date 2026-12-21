import type { Lang } from "./i18n";
import { LocalMap } from "./LocalMap";
import { words } from "./words";
import { Component, lazy, Suspense, type ReactNode } from "react";
import type { Props } from "./ConsoleMap";

const MapCanvas = lazy(() => import("./ConsoleMap").then((m) => ({ default: m.ConsoleMap })));
function available() {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}
export class MapGuard extends Component<Props & { lang: Lang }, { failed: boolean; online: boolean }> {
  state = { failed: false, online: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidMount() {
    this.props.onSettled();
  }
  componentDidUpdate(_: Props, old: { failed: boolean }) {
    if (!old.failed && this.state.failed) this.props.onSettled();
  }
  fail = () => this.setState({ failed: true });
  render(): ReactNode {
    const t = words(this.props.lang);
    if (!this.state.online || this.state.failed)
      return (
        <div className="map-fallback" tabIndex={0} role="region" aria-label={this.props.label}>
          <strong>
            {this.props.label} · {t("diagram")}
          </strong>
          <LocalMap {...this.props} />
          <div className="map-choice">
            {this.state.failed && <p role="alert">{t("tileError")}</p>}
            <button
              type="button"
              aria-describedby="tile-notice"
              onClick={() => this.setState({ online: true, failed: !available() })}
            >
              {t("onlineMap")}
            </button>
            <small id="tile-notice">{t("tileNotice")}</small>
          </div>
        </div>
      );
    return (
      <>
        <button type="button" className="map-local" onClick={() => this.setState({ online: false })}>
          {t("diagram")}
        </button>
        <Suspense fallback={<p role="status">{words(this.props.lang)("loadingNow")}</p>}>
          <MapCanvas {...this.props} fail={this.fail} />
        </Suspense>
      </>
    );
  }
}
