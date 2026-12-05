import type { Map as MlMap } from "maplibre-gl";

type PaintKey = Parameters<MlMap["getPaintProperty"]>[1];

/**
 * The OpenFreeMap "fiord" basemap is built in slate blues. AEGIS X uses a
 * warm-neutral palette, so every basemap colour is re-drawn as a warm grey with
 * the same relative lightness: roads stay brighter than land, labels stay
 * readable, and the amber/zone overlays added later remain the only colour.
 */

const COLOR_PROPS: Record<string, PaintKey[]> = {
  background: ["background-color"],
  fill: ["fill-color", "fill-outline-color"],
  line: ["line-color"],
  "fill-extrusion": ["fill-extrusion-color"],
  symbol: ["text-color", "text-halo-color", "icon-color"],
  circle: ["circle-color", "circle-stroke-color"],
};

const HUE = 36; // amber-leaning warm grey
const SAT = 0.1;

let ctx: CanvasRenderingContext2D | null = null;

function parse(value: string): [number, number, number, number] | null {
  ctx ??= document.createElement("canvas").getContext("2d");
  if (!ctx) return null;
  const sentinel = "#010203";
  ctx.fillStyle = sentinel;
  ctx.fillStyle = value;
  const out = ctx.fillStyle;
  if (out === sentinel && value.toLowerCase() !== sentinel) return null;
  if (out.startsWith("#")) {
    const n = Number.parseInt(out.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  const m = out.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r, g, b, a = "1"] = m[1].split(",").map((s) => s.trim());
  return [Number(r), Number(g), Number(b), Number(a)];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}

function warm(value: string): string | null {
  const rgba = parse(value);
  if (!rgba) return null;
  const [r, g, b, a] = rgba;
  const y = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const l = 0.05 + 0.85 * y ** 1.6;
  const [wr, wg, wb] = hslToRgb(HUE, SAT, l);
  return `rgba(${wr}, ${wg}, ${wb}, ${a})`;
}

function remap(value: unknown): unknown {
  if (typeof value === "string") return warm(value) ?? value;
  if (Array.isArray(value)) return value.map(remap);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, remap(v)]));
  }
  return value;
}

/** Recolour every layer already in the style; call once on "load", before adding overlays. */
export function warmBasemap(map: MlMap): void {
  for (const layer of map.getStyle().layers) {
    for (const prop of COLOR_PROPS[layer.type] ?? []) {
      const current = map.getPaintProperty(layer.id, prop);
      if (current === undefined || current === null) continue;
      try {
        map.setPaintProperty(layer.id, prop, remap(current) as typeof current);
      } catch {
        // A property whose expression cannot take a literal colour keeps the style's value.
      }
    }
  }
}
