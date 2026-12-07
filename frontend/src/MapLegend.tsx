import type { CSSProperties } from "react";
import type { ConsoleCopy } from "./consoleCopy";

type Props = {
  copy: ConsoleCopy["legend"];
  incident: boolean;
  zones: boolean;
  /** The first hospital's marker label in the page's digits, or null when none is drawn. */
  hospital: string | null;
  closure: boolean;
  route: boolean;
  smoke: boolean;
  /** Collapsed behind its title on small screens. */
  compact: boolean;
  style: CSSProperties;
};

/** Explains each mark on the map. Only the marks currently drawn are listed. */
export function MapLegend({ copy, incident, zones, hospital, closure, route, smoke, compact, style }: Props) {
  if (!zones) return null;
  const items = (
    <ul className="map-legend-list">
      {incident && (
        <li>
          <span className="map-key map-key-incident" aria-hidden="true" />
          {copy.incident}
        </li>
      )}
      <li>
        <span className="map-key map-key-zones" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        {copy.zones}
      </li>
      {hospital && (
        <li>
          <span className="map-key map-key-hospital" aria-hidden="true">
            {hospital}
          </span>
          {copy.hospital}
        </li>
      )}
      {route && (
        <li>
          <span className="map-key map-key-route" aria-hidden="true" />
          {copy.route}
        </li>
      )}
      {closure && (
        <li>
          <span className="map-key map-key-closure" aria-hidden="true" />
          {copy.closure}
        </li>
      )}
      {smoke && (
        <li>
          <span className="map-key map-key-smoke" aria-hidden="true" />
          {copy.smoke}
        </li>
      )}
    </ul>
  );
  if (compact) {
    return (
      <details className="map-legend" style={style}>
        <summary>{copy.title}</summary>
        {items}
      </details>
    );
  }
  return (
    <section className="map-legend" style={style} aria-label={copy.title}>
      {items}
    </section>
  );
}
