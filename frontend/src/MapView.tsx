import {
  type GeoJSONSource,
  getRTLTextPluginStatus,
  LngLatBounds,
  Map as MlMap,
  type MapMouseEvent,
  NavigationControl,
  setRTLTextPlugin,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import type { GeoZone, HospitalAssignment, LatLon } from "./api";

// MapLibre loads this self-contained build in its workers to shape Arabic labels.
const RTL_PLUGIN = new URL(
  "../node_modules/@mapbox/mapbox-gl-rtl-text/dist/mapbox-gl-rtl-text.js",
  import.meta.url,
).href;
// Use a style that supports 3D buildings and terrain
const STYLE = "https://tiles.openfreemap.org/styles/fiord";
const CAIRO: [number, number] = [31.235, 30.044];
const HAZARD = { red: "#E5484D", orange: "#F08A24", yellow: "#F2C94C" };
const ADVISORY = "#9AA3C7";

type Collection = GeoJSON.FeatureCollection;
const empty = (): Collection => ({ type: "FeatureCollection", features: [] });

function zonesGeoJson(zones: GeoZone[]): Collection {
  const order = { yellow: 0, orange: 1, red: 2 };
  const sorted = [...zones].sort(
    (a, b) =>
      (a.kind === "advisory" ? 0 : 10) + order[a.level] -
      ((b.kind === "advisory" ? 0 : 10) + order[b.level]),
  );
  return {
    type: "FeatureCollection",
    features: sorted.map((z) => ({
      type: "Feature",
      properties: {
        level: z.level,
        kind: z.kind,
        color: z.kind === "advisory" ? ADVISORY : HAZARD[z.level],
      },
      geometry: { type: "Polygon", coordinates: [[...z.polygon, z.polygon[0]]] },
    })),
  };
}

function pointsGeoJson(pin: LatLon | null, hospitals: HospitalAssignment[]): Collection {
  const features: GeoJSON.Feature[] = hospitals.map((h) => ({
    type: "Feature",
    properties: { kind: "hospital", label: h.patients > 0 ? String(h.patients) : "" },
    geometry: { type: "Point", coordinates: [h.lon, h.lat] },
  }));
  if (pin) {
    features.push({
      type: "Feature",
      properties: { kind: "incident", label: "" },
      geometry: { type: "Point", coordinates: [pin.lon, pin.lat] },
    });
  }
  return { type: "FeatureCollection", features };
}

interface Props {
  pin: LatLon | null;
  zones: GeoZone[];
  hospitals: HospitalAssignment[];
  onPick: (p: LatLon) => void;
  label: string;
}

export function MapView({ pin, zones, hospitals, onPick, label }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const ready = useRef(false);
  const pick = useRef(onPick);
  pick.current = onPick;
  const latest = useRef({ pin, zones, hospitals });
  latest.current = { pin, zones, hospitals };

  const sync = () => {
    const m = map.current;
    if (!m || !ready.current) return;
    const { pin: p, zones: z, hospitals: h } = latest.current;
    (m.getSource("zones") as GeoJSONSource).setData(zonesGeoJson(z));
    (m.getSource("points") as GeoJSONSource).setData(pointsGeoJson(p, h));
  };

  useEffect(() => {
    if (!container.current) return;
    if (getRTLTextPluginStatus() === "unavailable") {
      void setRTLTextPlugin(RTL_PLUGIN, true);
    }
    const m = new MlMap({
      container: container.current,
      style: STYLE,
      center: CAIRO,
      zoom: 10.5,
      pitch: 45,       // 3D tilt
      bearing: 0,      // North-up
      attributionControl: { compact: true },
    });
    map.current = m;
    m.addControl(new NavigationControl({ showCompass: true }), "bottom-left");
    m.on("load", () => {
      // Add terrain source for 3D elevation
      m.addSource("terrain", {
        type: "raster-dem",
        url: "mapbox://mapbox.terrain-rgb",
        tileSize: 256,
        maxzoom: 14,
      });
      m.setTerrain({ source: "terrain", exaggeration: 1.5 });

      // Add 3D buildings layer from the style (fiord includes building extrusion)
      // The style already includes building layers, we just ensure they're visible
      const buildingLayerIds = m.getStyle().layers
        ?.filter((l) => l.type === "fill-extrusion")
        .map((l) => l.id) ?? [];
      buildingLayerIds.forEach((id) => {
        m.setLayoutProperty(id, "visibility", "visible");
      });

      m.addSource("zones", { type: "geojson", data: empty() });
      m.addSource("points", { type: "geojson", data: empty() });
      m.addLayer({
        id: "zone-fill",
        type: "fill",
        source: "zones",
        paint: {
          "fill-color": ["get", "color"],
          "fill-opacity": ["case", ["==", ["get", "kind"], "advisory"], 0.1, 0.22],
        },
      });
      m.addLayer({
        id: "zone-line",
        type: "line",
        source: "zones",
        filter: ["==", ["get", "kind"], "cordon"],
        paint: { "line-color": ["get", "color"], "line-width": 2 },
      });
      m.addLayer({
        id: "zone-advisory-line",
        type: "line",
        source: "zones",
        filter: ["==", ["get", "kind"], "advisory"],
        paint: { "line-color": ADVISORY, "line-width": 1.5, "line-dasharray": [3, 2] },
      });
      m.addLayer({
        id: "hospital",
        type: "circle",
        source: "points",
        filter: ["==", ["get", "kind"], "hospital"],
        paint: {
          "circle-radius": 11,
          "circle-color": "#E8EEF3",
          "circle-stroke-color": "#12202B",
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
        },
        paint: { "text-color": "#12202B" },
      });
      m.addLayer({
        id: "incident",
        type: "circle",
        source: "points",
        filter: ["==", ["get", "kind"], "incident"],
        paint: {
          "circle-radius": 7,
          "circle-color": "#12202B",
          "circle-stroke-color": "#E8EEF3",
          "circle-stroke-width": 3,
        },
      });
      ready.current = true;
      sync();
    });
    m.on("click", (e: MapMouseEvent) => pick.current({ lat: e.lngLat.lat, lon: e.lngLat.lng }));
    return () => {
      ready.current = false;
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(sync, [pin, zones, hospitals]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (zones.length) {
      const bounds = new LngLatBounds();
      for (const z of zones.filter((zone) => zone.kind === "cordon")) {
        for (const c of z.polygon) bounds.extend(c);
      }
      for (const h of hospitals) bounds.extend([h.lon, h.lat]);
      if (!bounds.isEmpty()) m.fitBounds(bounds, { padding: 60, maxZoom: 16, duration: 600, pitch: 45, bearing: 0 });
    } else if (pin) {
      m.easeTo({ center: [pin.lon, pin.lat], zoom: Math.max(m.getZoom(), 14), duration: 600, pitch: 45, bearing: 0 });
    }
  }, [zones, hospitals, pin]);

  return <div ref={container} className="map" role="application" aria-label={label} />;
}
