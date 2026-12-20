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
export class MapGuard extends Component<Props & { lang: Lang }, { failed: boolean }> {
  state = { failed: !available() };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidMount() {
    if (this.state.failed) this.props.onSettled();
  }
  componentDidUpdate(_: Props, old: { failed: boolean }) {
    if (!old.failed && this.state.failed) this.props.onSettled();
  }
  fail = () => this.setState({ failed: true });
  render(): ReactNode {
    if (this.state.failed)
      return (
        <div className="map-fallback">
          <strong>{this.props.label} · WebGL / offline</strong>
          <LocalMap {...this.props} />
          <div className="ax-row">
            <button type="button" onClick={() => this.setState({ failed: !available() })}>
              ↻ {this.props.label}
            </button>
            <a href="#/console">↗ {words(this.props.lang)("report")}</a>
          </div>
        </div>
      );
    return (
      <Suspense>
        <MapCanvas {...this.props} fail={this.fail} />
      </Suspense>
    );
  }
}
