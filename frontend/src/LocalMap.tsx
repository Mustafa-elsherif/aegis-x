import { useState } from "react";
import type { Props } from "./ConsoleMap";
import type { Lang } from "./i18n";
import { Mark } from "./Surface";
import { words } from "./words";

/** Local equirectangular projection of actual solver output. No backdrop or guessed streets. */
export function LocalMap({ pin, zones, hospitals, closures, routes, label, lang }: Props & { lang: Lang }) {
  const [wide, show] = useState(false);
  const t = words(lang);
  if (!pin)
    return (
      <div className="map-intro">
        <Mark icon="location" />
        <p>{t("pinHint")}</p>
      </div>
    );
  if (!zones.length && !routes.length && !hospitals.length && !closures.length)
    return (
      <div className="map-intro">
        <Mark icon="location" />
        <bdi dir="ltr">
          {pin.lat.toFixed(5)}, {pin.lon.toFixed(5)}
        </bdi>
      </div>
    );
  const cos = Math.cos((pin.lat * Math.PI) / 180);
  const offset = ([lon, lat]: number[]) => [(lon - pin.lon) * 111320 * cos, (pin.lat - lat) * 111320];
  const polygon = zones.flatMap((z) => z.polygon);
  const network = [...hospitals, ...closures].map((h) => [h.lon, h.lat]);
  const extent = wide ? [...network, ...routes.flatMap((r) => r.path), ...polygon] : polygon;
  const scale =
    1 /
    extent.reduce((max, p) => {
      const [x, y] = offset(p);
      return Math.max(max, Math.abs(x) / 246, Math.abs(y) / 157);
    }, 0.25);
  const point = (p: number[]) => {
    const [x, y] = offset(p);
    return [280 + x * scale, 185 + y * scale];
  };
  const line = (p: number[][]) => p.map((x) => point(x).join(",")).join(" ");
  const step = 10 ** Math.floor(Math.log10(120 / scale));
  const sorted = [...zones].sort((a, b) => (b.distance_m ?? 0) - (a.distance_m ?? 0));
  const colors = { red: "#ff7568", orange: "#ffad60", yellow: "#fadb6b" };
  return (
    <div className="ax-plot">
      <div className="ax-row">
        <button aria-pressed={!wide} onClick={() => show(false)}>
          {t("zones")}
        </button>
        <button aria-pressed={wide} onClick={() => show(true)}>
          {t("path")}
        </button>
      </div>
      <svg viewBox="0 0 560 370" role="img" aria-label={label} style={{ direction: "ltr" }}>
        <defs>
          <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M28 0H0V28" fill="none" stroke="#3e3b34" />
          </pattern>
        </defs>
        <rect width="560" height="370" fill="url(#grid)" />
        <path d="M280 0V370 M0 185H560" stroke="#7f786b" strokeDasharray="4 5" />
        {sorted.map((z, i) => (
          <polygon
            key={i}
            points={line(z.polygon)}
            fill={colors[z.level]}
            fillOpacity={0.13}
            stroke={colors[z.level]}
            strokeWidth="2"
          />
        ))}
        {wide &&
          routes.map((r, i) => (
            <polyline
              key={i}
              fill="none"
              stroke="#90d6ff"
              strokeWidth={r.patients ? 4 : 2}
              points={line(r.path)}
            />
          ))}
        {wide &&
          hospitals.map((h, i) => {
            const [x, y] = point([h.lon, h.lat]);
            return (
              <g key={i}>
                <circle cx={x} cy={y} r="14" fill="#eee8db" />
                <text x={x} y={y + 6} fill="#171510" textAnchor="middle">
                  {i + 1}
                </text>
              </g>
            );
          })}
        {closures.map((c, i) => {
          const [x, y] = point([c.lon, c.lat]);
          return <circle key={i} cx={x} cy={y} r="6" stroke="#ff675d" strokeWidth="3" fill="#231915" />;
        })}
        <circle cx="280" cy="185" r="7" fill="#ffc55b" stroke="#211a13" strokeWidth="2" />
        <path d={"M18 338v6h" + step * scale + "v-6"} fill="none" stroke="white" strokeWidth="2" />
        <text x="18" y="333" fill="white">
          {step} m
        </text>
        <text x="505" y="32" fill="white">
          N ↑
        </text>
      </svg>
      <p dir="ltr">
        {pin.lat.toFixed(5)}, {pin.lon.toFixed(5)}
      </p>
      {!wide && (
        <div className="ax-row">
          {sorted.map((z, i) => (
            <bdi key={i} style={{ color: colors[z.level] }}>
              {t(z.level)} · {z.distance_m ?? "—"} m
            </bdi>
          ))}
        </div>
      )}
      {wide && (
        <details>
          <summary>
            {t("directory")} · {hospitals.length}
          </summary>
          {hospitals.map((h, i) => (
            <p key={i}>
              {i + 1} · {h.name}
            </p>
          ))}
          <a href="https://www.openstreetmap.org/copyright" rel="noreferrer" target="_blank">
            © OpenStreetMap contributors
          </a>
        </details>
      )}
      <small>{t("schematic")}</small>
    </div>
  );
}
