import {
  type GeoJSONSource,
  getRTLTextPluginStatus,
  LngLatBounds,
  Map as MlMap,
  type MapMouseEvent,
  setRTLTextPlugin,
  setWorkerUrl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import MAP_WORKER from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { useEffect, useRef } from "react";
import type { Conditions, GeoZone, HospitalAssignment, IncidentActionPlan, LatLon } from "./api";

type Closure = IncidentActionPlan["closures"][number];
type Route = IncidentActionPlan["response_routes"][number];
import { warmBasemap } from "./mapTheme";

// MapLibre looks for its worker next to its own module, which a bundle moves; point it
// at the copy the build emits.
setWorkerUrl(MAP_WORKER);

// MapLibre loads this self-contained build in its workers to shape Arabic labels.
const RTL_PLUGIN = new URL(
  "../node_modules/@mapbox/mapbox-gl-rtl-text/dist/mapbox-gl-rtl-text.js",
  import.meta.url,
).href;

// OpenFreeMap "fiord": a dark vector basemap whose openmaptiles source carries
// building footprints with render_height, which the console raises into 3D.
const STYLE = "https://tiles.openfreemap.org/styles/fiord";

const OVERVIEW = {center:[30.8,27.3] as [number,number], zoom:5, pitch:0, bearing:0};

const HAZARD = { red: "#E5484D", orange: "#F08A24", yellow: "#F2C94C" };
const ADVISORY = "#A39C90";
// Hot zones stand tallest so the rings read as a stack from the side.
const HEIGHT = { red: 90, orange: 55, yellow: 25 };
const GROW_ORDER: GeoZone["level"][] = ["red", "orange", "yellow"];

type Collection = GeoJSON.FeatureCollection;
const empty = (): Collection => ({ type: "FeatureCollection", features: [] });

function zonesGeoJson(zones: GeoZone[]): Collection {
  return {
    type: "FeatureCollection",
    features: zones.map((z) => ({
      type: "Feature",
      properties: {
        level: z.level,
        kind: z.kind,
        color: z.kind === "advisory" ? ADVISORY : HAZARD[z.level],
        height: z.kind === "advisory" ? 8 : HEIGHT[z.level],
      },
      geometry: { type: "Polygon", coordinates: [[...z.polygon, z.polygon[0]]] },
    })),
  };
}

/** Hospitals carry their rank by travel time, the same order as the hospital list. */
function pointsGeoJson(pin: LatLon | null, hospitals: HospitalAssignment[], closures: Closure[], digits: (n: number) => string): Collection {
  const features: GeoJSON.Feature[] = hospitals.map((h, i) => ({
    type: "Feature",
    properties: { kind: "hospital", label: digits(i + 1) },
    geometry: { type: "Point", coordinates: [h.lon, h.lat] },
  }));
  for (const c of closures) {
    features.push({ type: "Feature", properties: { kind: "closure", label: "" }, geometry: { type: "Point", coordinates: [c.lon, c.lat] } });
  }
  if (pin) {
    features.push({
      type: "Feature",
      properties: { kind: "incident", label: "" },
      geometry: { type: "Point", coordinates: [pin.lon, pin.lat] },
    });
  }
  return { type: "FeatureCollection", features };
}

/** Road paths from the casualty collection point; receiving hospitals are drawn stronger. */
function routesGeoJson(routes: Route[]): Collection {
  return {
    type: "FeatureCollection",
    features: routes
      .filter((r) => r.path.length > 1)
      .map((r) => ({
        type: "Feature",
        properties: { receiving: r.patients > 0 },
        geometry: { type: "LineString", coordinates: r.path },
      })),
  };
}

/** Metres to degrees around a latitude, for drawing the wind cone. */
function offset(p: LatLon, metres: number, bearingDeg: number): [number, number] {
  const b = (bearingDeg * Math.PI) / 180;
  const dLat = (metres * Math.cos(b)) / 111_320;
  const dLon = (metres * Math.sin(b)) / (111_320 * Math.cos((p.lat * Math.PI) / 180));
  return [p.lon + dLon, p.lat + dLat];
}

/**
 * A cone that opens downwind of the source, as long as the farthest hazard zone.
 * It shows where the measured wind carries the release; the zones themselves come
 * from the hazard models.
 */
function plumeGeoJson(source: LatLon | null, wind: Conditions | null, zones: GeoZone[]): Collection {
  if (!source || !wind || zones.length === 0) return empty();
  const reach = Math.max(...zones.map((z) => z.distance_m ?? 0), 400);
  const downwind = (wind.wind_from_deg + 180) % 360;
  const half = wind.wind_speed_m_s < 2 ? 35 : 22;
  const ring: [number, number][] = [[source.lon, source.lat]];
  for (let a = -half; a <= half; a += 4) ring.push(offset(source, reach, downwind + a));
  ring.push([source.lon, source.lat]);
  return {
    type: "FeatureCollection",
    features: [{ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [ring] } }],
  };
}

export interface Props {
  fail?:()=>void;
  pin: LatLon | null;
  zones: GeoZone[];
  hospitals: HospitalAssignment[];
  closures: Closure[];
  routes: Route[];
  /** Formats a hospital rank in the reader's numerals. */
  digits: (n: number) => string;
  wind: Conditions | null;
  /** Space the rails cover on each side, so fitted views stay in the open middle. */
  padding: { left: number; right: number; top: number; bottom: number };
  reduced: boolean;
  onPick: (p: LatLon) => void;
  /** Called once the map has loaded and the incident is in view. */
  onSettled: () => void;
  label: string;
}

export function ConsoleMap({ fail,pin, zones, hospitals, closures, routes, digits, wind, padding, reduced, onPick, onSettled, label }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const ready = useRef(false);
  const handlers = useRef({ onPick, onSettled });
  const latest = useRef({ pin, zones, hospitals, closures, routes, digits, wind, padding });
  useEffect(() => {
    handlers.current = { onPick, onSettled };
    latest.current = { pin, zones, hospitals, closures, routes, digits, wind, padding };
  });

  useEffect(() => {
    if (!container.current) return;
    if (getRTLTextPluginStatus() === "unavailable") {
      void setRTLTextPlugin(RTL_PLUGIN, true);
    }
    const m = new MlMap({
      container: container.current,
      style: STYLE,
      center: OVERVIEW.center,
      zoom: OVERVIEW.zoom,
      pitch: OVERVIEW.pitch,
      bearing: OVERVIEW.bearing,
      maxPitch: 70,
      attributionControl: { compact: true },
    });
    map.current = m;
    const timer=window.setTimeout(()=>{if(!ready.current)fail?.()},12000);
    m.on("error",()=>{if(!ready.current)fail?.()});
    m.on("webglcontextlost",()=>fail?.());
    // MapLibre opens the compact attribution on first load; keep it folded
    // to the (i) button so no text sits on the map.
    // It can reopen while sources arrive, so fold on each update until the
    // map is first idle; after that only the reader opens it.
    const foldAttribution = () => {
      m.getContainer()
        .querySelector(".maplibregl-ctrl-attrib")
        ?.classList.remove("maplibregl-compact-show");
    };
    m.on("sourcedata", foldAttribution);
    m.once("idle", () => {
      foldAttribution();
      m.off("sourcedata", foldAttribution);
    });

    m.on("load", () => {
      warmBasemap(m);
      const firstSymbol = m.getStyle().layers.find((l) => l.type === "symbol")?.id;
      if (m.getSource("openmaptiles")) {
        m.addLayer(
          {
            id: "buildings-3d",
            type: "fill-extrusion",
            source: "openmaptiles",
            "source-layer": "building",
            minzoom: 13,
            paint: {
              "fill-extrusion-color": "#2C2823",
              "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6],
              "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
              "fill-extrusion-opacity": 0.88,
            },
          },
          firstSymbol,
        );
      }
      m.addSource("plume", { type: "geojson", data: empty() });
      m.addSource("zones", { type: "geojson", data: empty() });
      m.addSource("points", { type: "geojson", data: empty() });
      m.addSource("routes", { type: "geojson", data: empty() });
      m.addLayer({
        id: "plume-fill",
        type: "fill",
        source: "plume",
        paint: { "fill-color": "#EDE9E2", "fill-opacity": 0.06 },
      });
      m.addLayer({
        id: "plume-line",
        type: "line",
        source: "plume",
        paint: { "line-color": "#EDE9E2", "line-opacity": 0.45, "line-width": 1, "line-dasharray": [2, 3] },
      });
      m.addLayer({
        id: "zone-extrusion",
        type: "fill-extrusion",
        source: "zones",
        filter: ["==", ["get", "kind"], "cordon"],
        paint: {
          "fill-extrusion-color": ["get", "color"],
          "fill-extrusion-height": ["get", "height"],
          "fill-extrusion-opacity": 0.22,
        },
      });
      m.addLayer({
        id: "zone-ring",
        type: "line",
        source: "zones",
        filter: ["==", ["get", "kind"], "cordon"],
        paint: {
          "line-color": ["get", "color"],
          "line-width": 2,
          "line-opacity": 0.95,
          "line-opacity-transition": { duration: reduced ? 0 : 400, delay: 0 },
        },
      });
      m.addLayer({
        id: "zone-advisory-line",
        type: "line",
        source: "zones",
        filter: ["==", ["get", "kind"], "advisory"],
        paint: { "line-color": ADVISORY, "line-width": 1.5, "line-dasharray": [3, 2] },
      });
      m.addLayer({
        id: "route-casing",
        type: "line",
        source: "routes",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#0E0D0B", "line-width": ["case", ["get", "receiving"], 6, 4], "line-opacity": 0.7 },
      });
      m.addLayer({
        id: "route",
        type: "line",
        source: "routes",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#7FB8E6",
          "line-width": ["case", ["get", "receiving"], 3.5, 2],
          "line-opacity": ["case", ["get", "receiving"], 0.95, 0.55],
        },
      });
      m.addLayer({
        id: "closure",
        type: "circle",
        source: "points",
        filter: ["==", ["get", "kind"], "closure"],
        paint: {
          "circle-radius": 5,
          "circle-color": "#0E0D0B",
          "circle-stroke-color": HAZARD.red,
          "circle-stroke-width": 2.5,
        },
      });
      m.addLayer({
        id: "hospital",
        type: "circle",
        source: "points",
        filter: ["==", ["get", "kind"], "hospital"],
        paint: {
          "circle-radius": 10,
          "circle-color": "#EDE9E2",
          "circle-stroke-color": "#0E0D0B",
          "circle-stroke-width": 2,
        },
      });
      m.addLayer({
        id: "hospital-label",
        type: "symbol",
        source: "points",
        filter: ["==", ["get", "kind"], "hospital"],
        layout: {
          "text-field": ["get", "label"],
          "text-font": ["Noto Sans Bold"],
          "text-size": 12,
          "text-allow-overlap": true,
          "text-ignore-placement": true,
        },
        paint: { "text-color": "#0E0D0B" },
      });
      m.addLayer({
        id: "incident",
        type: "circle",
        source: "points",
        filter: ["==", ["get", "kind"], "incident"],
        paint: {
          "circle-radius": 8,
          "circle-color": "#F2A007",
          "circle-stroke-color": "#0E0D0B",
          "circle-stroke-width": 2,
        },
      });
      ready.current = true;
      draw(m, latest.current, reduced);

      handlers.current.onSettled();
    });
    m.on("click", (e: MapMouseEvent) => handlers.current.onPick({ lat: e.lngLat.lat, lon: e.lngLat.lng }));

    return () => {
      window.clearTimeout(timer);
      ready.current = false;
      map.current = null;
      // Removing the map while its workers still parse tiles rejects their pending
      // messages; let them drain first (bounded, in case the network stalls).
      m.stop();
      let gone = false;
      const remove = () => {
        if (gone) return;
        gone = true;
        m.remove();
      };
      if (m.loaded()) remove();
      else {
        m.once("idle", remove);
        m.once("error", remove);
        window.setTimeout(remove, 4000);
      }
    };
    // The map is built once; later prop changes are drawn by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m || !ready.current) return;
    return draw(m, { pin, zones, hospitals, closures, routes, digits, wind, padding }, reduced);
  }, [pin, zones, hospitals, closures, routes, digits, wind, padding, reduced]);

  return <div ref={container} className="console-map" role="application" aria-label={label} />;
}

/** Puts the current state on the map; zones grow hot, warm, then cold, 250 ms apart. */
function draw(
  m: MlMap,
  s: Pick<Props, "pin" | "zones" | "hospitals" | "closures" | "routes" | "digits" | "wind" | "padding">,
  reduced: boolean,
): () => void {
  (m.getSource("points") as GeoJSONSource).setData(pointsGeoJson(s.pin, s.hospitals, s.closures, s.digits));
  (m.getSource("routes") as GeoJSONSource).setData(routesGeoJson(s.routes));
  (m.getSource("plume") as GeoJSONSource).setData(plumeGeoJson(s.pin, s.wind, s.zones));
  const zonesSource = m.getSource("zones") as GeoJSONSource;
  const timers: number[] = [];
  if (reduced || s.zones.length === 0) {
    zonesSource.setData(zonesGeoJson(s.zones));
  } else {
    GROW_ORDER.forEach((_, i) => {
      const levels = new Set(GROW_ORDER.slice(0, i + 1));
      timers.push(
        window.setTimeout(
          () => zonesSource.setData(zonesGeoJson(s.zones.filter((z) => z.kind === "advisory" || levels.has(z.level)))),
          i * 250,
        ),
      );
    });
  }
  if (s.zones.length > 0) {
    const bounds = new LngLatBounds();
    for (const z of s.zones) for (const p of z.polygon) bounds.extend(p);
    // The zones and the nearest hospital; farther hospitals stay a pan away
    // so the zones are not shrunk to specks.
    if (s.pin) bounds.extend([s.pin.lon, s.pin.lat]);
    const nearest = s.hospitals[0];
    if (nearest) bounds.extend([nearest.lon, nearest.lat]);
    m.fitBounds(bounds, {
      padding: { left: s.padding.left + 32, right: s.padding.right + 32, top: s.padding.top + 32, bottom: s.padding.bottom + 32 },
      pitch: 50,
      maxZoom: 15.5,
      duration: reduced ? 0 : 1200,
    });
  }
  return () => timers.forEach((t) => window.clearTimeout(t));
}
