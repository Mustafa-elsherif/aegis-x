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
export function loadPlate(): Promise<Plate> {
  request ??= fetch(plateUrl)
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
