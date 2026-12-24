import {
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getStreets, type LatLon, type RoadKind, type StreetLine, type StreetMap } from "./api";
import { PlateMarks } from "./CityPlate";
import type { Props } from "./ConsoleMap";
import { formatNumber, type Lang } from "./i18n";
import { usePlate, type Plate } from "./plate";
import { words } from "./words";

const M_LAT = 110_540;
const mLon = (lat: number) => 111_320 * Math.cos((lat * Math.PI) / 180);
const CAIRO: LatLon = { lat: 30.05, lon: 31.262 };
/** The server answers for these radii; the view asks for the smallest that covers it. */
const RADII = [600, 1500, 3500, 6000];
/** Carriageway widths in metres, drawn no thinner than the second number in pixels. */
const WIDTH: Record<RoadKind, [number, number]> = {
  motorway: [18, 3.4],
  trunk: [16, 3],
  primary: [13, 2.4],
  secondary: [10, 1.7],
  tertiary: [7, 1.1],
};
const KINDS: RoadKind[] = ["tertiary", "secondary", "primary", "trunk", "motorway"];
const MIN_SCALE = 0.012;
const MAX_SCALE = 6;

/** Metres east and north of the origin at the centre of the view, and pixels per metre. */
interface View {
  x: number;
  y: number;
  k: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const plateOffset = (plate: Plate, origin: LatLon) => {
  const [west, south, , north] = plate.bbox;
  // Metres per plate unit, the same on both axes at this latitude.
  const unit = ((north - south) * M_LAT) / plate.size[1];
  const unitX = ((plate.bbox[2] - west) * mLon(origin.lat)) / plate.size[0];
  return {
    a: unitX,
    d: -unit,
    e: (west - origin.lon) * mLon(origin.lat),
    f: (north - origin.lat) * M_LAT,
  };
};

function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, set] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      set((old) => (old.w === width && old.h === height ? old : { w: width, h: height }));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}

/** Streets around the centre of the view, kept until the view leaves what was fetched. */
function useStreets(centre: LatLon, reach: number, visible: boolean) {
  const [loaded, set] = useState<{ at: LatLon; radius: number; map: StreetMap } | null>(null);
  const radius = RADII.find((r) => r >= reach);
  const away = loaded
    ? Math.hypot(
        (centre.lon - loaded.at.lon) * mLon(centre.lat),
        (centre.lat - loaded.at.lat) * M_LAT,
      )
    : Infinity;
  const enough = loaded !== null && away + reach <= loaded.radius && loaded.radius <= reach * 7;
  const wanted = visible && radius !== undefined && !enough;
  const { lat, lon } = centre;
  useEffect(() => {
    if (!wanted || radius === undefined) return;
    const ctrl = new AbortController();
    const wait = window.setTimeout(() => {
      getStreets({ lat, lon }, radius, ctrl.signal)
        .then((map) => {
          if (!ctrl.signal.aborted) set({ at: { lat, lon }, radius, map });
        })
        .catch(() => undefined);
    }, 180);
    return () => {
      window.clearTimeout(wait);
      ctrl.abort();
    };
  }, [wanted, radius, lat, lon]);
  return loaded;
}

const linePath = (xy: number[]) => {
  let d = `M${xy[0]} ${xy[1]}`;
  for (let i = 2; i < xy.length; i += 2) d += `L${xy[i]} ${xy[i + 1]}`;
  return d;
};

/** One label per street name, on its longest straight stretch, clear of the others. */
function labels(
  streets: StreetLine[],
  arabic: boolean,
  toScreen: (x: number, y: number) => [number, number],
  w: number,
  h: number,
) {
  const best = new Map<string, { x: number; y: number; angle: number; length: number }>();
  for (const s of streets) {
    const name = (arabic ? s.name_ar : null) ?? s.name;
    if (!name || name.length > 34) continue;
    for (let i = 0; i + 3 < s.xy.length; i += 2) {
      const [x0, y0] = toScreen(s.xy[i], s.xy[i + 1]);
      const [x1, y1] = toScreen(s.xy[i + 2], s.xy[i + 3]);
      const length = Math.hypot(x1 - x0, y1 - y0);
      const x = (x0 + x1) / 2,
        y = (y0 + y1) / 2;
      if (length < name.length * 6.2 || x < 40 || y < 40 || x > w - 40 || y > h - 40) continue;
      if ((best.get(name)?.length ?? 0) >= length) continue;
      let angle = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
      if (angle > 90) angle -= 180;
      if (angle < -90) angle += 180;
      best.set(name, { x, y, angle, length });
    }
  }
  const placed: { name: string; x: number; y: number; angle: number }[] = [];
  for (const [name, p] of [...best].sort((a, b) => b[1].length - a[1].length)) {
    if (placed.length >= 12) break;
    if (placed.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 90)) placed.push({ name, ...p });
  }
  return placed;
}

/**
 * The incident on its real streets, drawn by the page from the installed twin and the
 * solvers' output. Nothing here asks a tile provider.
 */
export function LocalMap({
  pin,
  zones,
  hospitals,
  closures,
  routes,
  wind,
  label,
  lang,
  onPick,
  pickable,
  fixed,
}: Omit<Props, "fail" | "padding" | "reduced" | "onSettled" | "digits"> & {
  lang: Lang;
  pickable: boolean;
  /** A recorded street map: drawn as a still figure, with nothing fetched. */
  fixed?: StreetMap;
}) {
  const t = words(lang);
  const n = (v: number) => formatNumber(v, lang);
  const [metres, kilometres] = lang === "ar" ? ["م", "كم"] : ["m", "km"];
  const length = (m: number) => (m >= 1000 ? `${n(m / 1000)} ${kilometres}` : `${n(m)} ${metres}`);
  const plate = usePlate(!fixed);
  const [ref, { w, h }] = useSize();
  const [wide, show] = useState(false);
  const origin = pin ?? CAIRO;
  const { lat: lat0, lon: lon0 } = origin;
  const cos = mLon(lat0);
  const local = useMemo(
    () =>
      ([lon, lat]: number[]): [number, number] => [(lon - lon0) * cos, (lat - lat0) * M_LAT],
    [lat0, lon0, cos],
  );

  const fitted = useMemo<View>(() => {
    if (!w || !h) return { x: 0, y: 0, k: 0.02 };
    if (!pin) return { x: 0, y: 0, k: clamp(Math.max(w / 46_000, h / 29_000), MIN_SCALE, 1) };
    if (wide) {
      const all = [
        [lon0, lat0],
        ...routes.filter((r) => r.patients > 0 || routes.every((q) => !q.patients)).flatMap((r) => r.path),
        ...hospitals.filter((x) => x.patients > 0 || hospitals.every((q) => !q.patients)).map((x) => [x.lon, x.lat]),
      ].map(local);
      const xs = all.map((p) => p[0]),
        ys = all.map((p) => p[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const k = Math.min((w - 90) / Math.max(x1 - x0, 300), (h - 120) / Math.max(y1 - y0, 300));
      return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, k: clamp(k, MIN_SCALE, 2) };
    }
    const reach = zones.length
      ? Math.max(120, ...zones.flatMap((z) => z.polygon).map((p) => Math.hypot(...local(p))))
      : 700;
    return { x: 0, y: 0, k: clamp(Math.min(w, h) / 2 / (reach * (fixed ? 2.3 : zones.length ? 1.8 : 1)), MIN_SCALE, MAX_SCALE) };
  }, [w, h, pin, wide, zones, hospitals, routes, local, lat0, lon0, fixed]);

  const [moved, move] = useState<{ from: View; view: View } | null>(null);
  // A new fit (another point, zones arriving, the other tab) takes over from a manual view.
  const view = moved && moved.from === fitted ? moved.view : fitted;
  const setView = (next: View) =>
    move({ from: fitted, view: { ...next, k: clamp(next.k, MIN_SCALE, MAX_SCALE) } });
  const zoom = (factor: number, px = w / 2, py = h / 2) => {
    const k = clamp(view.k * factor, MIN_SCALE, MAX_SCALE);
    const gx = view.x + (px - w / 2) / view.k,
      gy = view.y - (py - h / 2) / view.k;
    setView({ k, x: gx - (px - w / 2) / k, y: gy + (py - h / 2) / k });
  };
  const latest = useRef(zoom);
  useEffect(() => {
    latest.current = zoom;
  });
  const still = fixed !== undefined;
  useEffect(() => {
    const node = ref.current;
    if (!node || still) return;
    // Zoom with the wheel only where the page itself does not scroll under the pointer.
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && window.matchMedia("(max-width: 70rem), (max-height: 32rem)").matches) return;
      e.preventDefault();
      const box = node.getBoundingClientRect();
      latest.current(Math.exp(-clamp(e.deltaY, -80, 80) * 0.006), e.clientX - box.left, e.clientY - box.top);
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, [ref, still]);

  const toScreen = (x: number, y: number): [number, number] => [
    w / 2 + (x - view.x) * view.k,
    h / 2 - (y - view.y) * view.k,
  ];
  const matrix = `matrix(${view.k} 0 0 ${-view.k} ${w / 2 - view.x * view.k} ${h / 2 + view.y * view.k})`;
  const centre = { lat: lat0 + view.y / M_LAT, lon: lon0 + view.x / cos };
  const reach = Math.min(Math.hypot(w, h) / 2 / view.k, 1e9);
  const fetched = useStreets(centre, reach, !fixed && w > 0 && h > 0);
  const loaded = fixed ? { at: origin, radius: fixed.radius_m, map: fixed } : fetched;
  const shift: [number, number] | null = loaded
    ? [(loaded.at.lon - lon0) * cos, (loaded.at.lat - lat0) * M_LAT]
    : null;
  const close = loaded !== null && shift !== null && reach <= RADII[RADII.length - 1] * 1.15;
  const near = close && loaded.map.streets.length > 0 ? loaded.map.streets : null;
  const lines = loaded?.map.streets;
  const grouped = useMemo(() => {
    if (!lines) return [];
    return KINDS.map((kind) => ({
      kind,
      d: lines
        .filter((s) => s.kind === kind)
        .map((s) => linePath(s.xy))
        .join(""),
    })).filter((g) => g.d);
  }, [lines]);

  const drag = useRef<{ id: number; x: number; y: number; view: View; far: boolean } | null>(null);
  const down = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 || still) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, view, far: false };
  };
  const over = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || e.pointerType === "touch") return;
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    if (!d.far && Math.hypot(dx, dy) < 5) return;
    if (!d.far) e.currentTarget.setPointerCapture(e.pointerId);
    d.far = true;
    setView({ ...d.view, x: d.view.x - dx / d.view.k, y: d.view.y + dy / d.view.k });
  };
  const up = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.far || !pickable || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = view.x + (e.clientX - box.left - w / 2) / view.k;
    const y = view.y - (e.clientY - box.top - h / 2) / view.k;
    onPick({ lat: lat0 + y / M_LAT, lon: lon0 + x / cos });
  };
  const keys = (e: ReactKeyboardEvent) => {
    const step = 60 / view.k;
    const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (by) setView({ ...view, x: view.x + by[0], y: view.y + by[1] });
    else if (e.key === "+" || e.key === "=") zoom(1.4);
    else if (e.key === "-") zoom(1 / 1.4);
    else if (e.key === "Enter" && pickable) onPick(centre);
    else return;
    e.preventDefault();
  };

  const sorted = [...zones].sort((a, b) => (b.distance_m ?? 0) - (a.distance_m ?? 0));
  const names = near && shift ? labels(near, lang === "ar", (x, y) => toScreen(x + shift[0], y + shift[1]), w, h) : [];
  const plateAt = plate ? plateOffset(plate, origin) : null;
  const far = Math.max(0, ...zones.map((z) => z.distance_m ?? 0));
  const smoke = pin && wind && far > 0 ? plume(wind.wind_from_deg, wind.wind_speed_m_s, Math.max(far, 60) * 1.35) : null;
  // The scale bar is the longest round length that fits, clear of the buttons beside it.
  const room = w < 620 ? 76 : 120;
  const power = 10 ** Math.floor(Math.log10(room / view.k));
  const bar = [5, 2, 1].map((m) => m * power).find((m) => m * view.k <= room) ?? power;
  const barAt = w < 620 ? (w - bar * view.k) / 2 : lang === "ar" ? w - bar * view.k - 16 : 16;
  const results = routes.length > 0 || hospitals.length > 0;
  const uncovered = pin !== null && close && loaded.map.twin_id === null;

  return (
    <div className="ax-map" ref={ref} data-picking={pickable}>
      {w > 0 && (
        <svg
          viewBox={`0 0 ${w} ${h}`}
          width={w}
          height={h}
          role="img"
          aria-label={label}
          tabIndex={still ? undefined : 0}
          onPointerDown={down}
          onPointerMove={over}
          onPointerUp={up}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onKeyDown={still ? undefined : keys}
        >
          <rect className="map-land" width={w} height={h} />
          {plate && plateAt && !near && reach > RADII[RADII.length - 1] && (
            <g transform={matrix} className="map-far">
              <g transform={`matrix(${plateAt.a} 0 0 ${plateAt.d} ${plateAt.e} ${plateAt.f})`}>
                <PlateMarks
                  plate={plate}
                  full={view.k > 0.03}
                  mark={Math.min(3, Math.round(35 / (view.k * plateAt.a)) / 10)}
                />
              </g>
            </g>
          )}
          {plate && plateAt && (near ? reach > 500 : reach <= RADII[RADII.length - 1]) && (
            <path
              className="plate-water"
              fillRule="evenodd"
              d={plate.water}
              transform={`${matrix} matrix(${plateAt.a} 0 0 ${plateAt.d} ${plateAt.e} ${plateAt.f})`}
            />
          )}
          {near && shift && (
            <g transform={`${matrix} translate(${shift[0]} ${shift[1]})`} className="map-streets">
              {grouped.map((g) => (
                <path key={g.kind + "c"} d={g.d} className="street-casing" strokeWidth={streetWidth(g.kind, view.k) + 2} />
              ))}
              {grouped.map((g) => (
                <path
                  key={g.kind}
                  d={g.d}
                  className={`street street-${g.kind}`}
                  strokeWidth={streetWidth(g.kind, view.k)}
                />
              ))}
            </g>
          )}
          {names.map((x) => (
            <text key={x.name} className="street-name" transform={`translate(${x.x} ${x.y}) rotate(${x.angle})`} dy="4">
              {x.name}
            </text>
          ))}
          <g transform={matrix}>
            {smoke && <path className="map-plume" d={smoke} />}
            {sorted.map((z, i) => (
              <polygon
                key={i}
                className={`map-zone zone-${z.kind === "advisory" ? "advisory" : z.level}`}
                points={z.polygon.map((p) => local(p).join(",")).join(" ")}
              />
            ))}
            {wide &&
              routes
                .filter((r) => r.path.length > 1)
                .map((r, i) => (
                  <polyline
                    key={i}
                    className={r.patients > 0 ? "map-route is-receiving" : "map-route"}
                    points={r.path.map((p) => local(p).join(",")).join(" ")}
                  />
                ))}
          </g>
          {sorted.map((z, i) => {
            if (z.kind === "advisory" || z.distance_m === null || z.distance_m * view.k < 34) return null;
            // Fan the labels out along the eastern side, so close rings stay readable.
            const angle = ((i - (sorted.length - 1) / 2) * 52 * Math.PI) / 180;
            const [x, y] = toScreen(z.distance_m * Math.cos(angle), -z.distance_m * Math.sin(angle));
            return (
              <g key={i} className={`zone-tag zone-${z.level}`} transform={`translate(${x} ${y})`}>
                <rect x="-26" y="-11" width="52" height="22" rx="3" />
                <text dy="4.5" direction="ltr">
                  {length(z.distance_m)}
                </text>
              </g>
            );
          })}
          {closures.map((c, i) => {
            const [x, y] = toScreen(...local([c.lon, c.lat]));
            return (
              <g key={i} className="map-closure" transform={`translate(${x} ${y})`}>
                <circle r="8" />
                <rect x="-5" y="-1.6" width="10" height="3.2" />
              </g>
            );
          })}
          {hospitals.map((x, i) => {
            const [a, b] = toScreen(...local([x.lon, x.lat]));
            if (a < -20 || b < -20 || a > w + 20 || b > h + 20) return null;
            return (
              <g key={x.hospital_id} className="map-hospital" transform={`translate(${a} ${b})`}>
                <rect x="-11" y="-11" width="22" height="22" rx="4" />
                <text dy="4.5">{n(i + 1)}</text>
              </g>
            );
          })}
          {pin && (
            <g className="map-incident" transform={`translate(${toScreen(0, 0).join(" ")})`}>
              <rect x="-10" y="-10" width="20" height="20" transform="rotate(45)" />
              <path d="M0-5.5V1.5M0 5V5.4" />
            </g>
          )}
          <g className="map-scale" transform={`translate(${barAt} ${h - 16})`}>
            <path d={`M0-6V0H${bar * view.k}V-6`} />
            <text x={(bar * view.k) / 2} y="-10">
              {length(bar)}
            </text>
          </g>
        </svg>
      )}
      <p className="map-credit">{t("streetSource")}</p>
      {!still && (
        <>
          <div className="map-top">
            {pin && results && (
              <div className="map-tabs">
                <button type="button" aria-pressed={!wide} onClick={() => show(false)}>
                  {t("zones")}
                </button>
                <button type="button" aria-pressed={wide} onClick={() => show(true)}>
                  {t("path")}
                </button>
              </div>
            )}
            <p className="map-intro">
              {pin ? (
                <bdi dir="ltr">
                  {pin.lat.toFixed(5)}, {pin.lon.toFixed(5)}
                </bdi>
              ) : (
                t(pickable ? "pickHint" : "pinHint")
              )}
              {uncovered && <small>{t("noStreets")}</small>}
            </p>
          </div>
          <div className="map-zoom">
            <button type="button" aria-label={t("zoomIn")} title={t("zoomIn")} onClick={() => zoom(1.6)}>
              +
            </button>
            <button type="button" aria-label={t("zoomOut")} title={t("zoomOut")} onClick={() => zoom(1 / 1.6)}>
              −
            </button>
            {moved && moved.from === fitted && (
              <button type="button" aria-label={t("recentre")} title={t("recentre")} onClick={() => move(null)}>
                ⌖
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

const streetWidth = (kind: RoadKind, k: number) => Math.max(WIDTH[kind][1], WIDTH[kind][0] * k);

/** A cone opening downwind, as long as the farthest zone. The zones come from the models. */
function plume(fromDeg: number, speed: number, reach: number): string {
  const towards = ((fromDeg + 180) * Math.PI) / 180;
  const half = ((speed < 2 ? 35 : 22) * Math.PI) / 180;
  let d = "M0 0";
  for (let i = -6; i <= 6; i++) {
    const a = towards + (half * i) / 6;
    d += `L${(Math.sin(a) * reach).toFixed(1)} ${(Math.cos(a) * reach).toFixed(1)}`;
  }
  return d + "Z";
}
