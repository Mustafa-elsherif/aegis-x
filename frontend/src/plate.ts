import { useEffect, useState } from "react";
import plateUrl from "./assets/cairo-plate.json?url";

/** Greater Cairo from the installed twin, drawn by backend/scripts/city_plate.py. */
export interface Plate {
  /** West, south, east and north in degrees. */
  bbox: [number, number, number, number];
  size: [number, number];
  /** The Nile and larger water bodies, islands cut out. */
  water: string;
  roads: Record<"motorway" | "primary" | "secondary" | "tertiary", string>;
  /** x, y and radius of each cell of residents. */
  people: [number, number, number][];
  hospitals: [number, number][];
  attribution: string;
}

let request: Promise<Plate> | undefined;

/** The plate is one static file of this site; a failed load can be tried again. */
function loadPlate(): Promise<Plate> {
  request ??= fetch(plateUrl, { priority: "low" })
    .then((r) => {
      if (!r.ok) throw new Error("plate");
      return r.json() as Promise<Plate>;
    })
    .catch((e: unknown) => {
      request = undefined;
      throw e;
    });
  return request;
}

/** The plate once it has arrived, or null. */
export function usePlate(wanted = true): Plate | null {
  const [plate, set] = useState<Plate | null>(null);
  useEffect(() => {
    if (!wanted) return;
    let on = true;
    loadPlate()
      .then((p) => on && set(p))
      .catch(() => undefined);
    return () => {
      on = false;
    };
  }, [wanted]);
  return plate;
}
