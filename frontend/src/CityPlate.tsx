import { memo, useEffect, useState } from "react";
import { loadPlate, type Plate } from "./plate";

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

/** Cairo's roads, residents and hospitals, as marks inside an svg. */
export const PlateMarks = memo(function PlateMarks({ plate, full = false }: { plate: Plate; full?: boolean }) {
  return (
    <g className="plate-marks" fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path className="plate-water" fillRule="evenodd" d={plate.water} />
      <g className="plate-people">
        {plate.people.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} />
        ))}
      </g>
      {full && <path className="plate-tertiary" d={plate.roads.tertiary} />}
      {(["secondary", "primary", "motorway"] as const).map((k) => (
        <g key={k}>
          <path className={`plate-casing plate-${k}`} d={plate.roads[k]} />
          <path className={`plate-line plate-${k}`} d={plate.roads[k]} />
        </g>
      ))}
      <g className="plate-hospitals">
        {plate.hospitals.map(([x, y], i) => (
          <rect key={i} x={x - 3} y={y - 3} width="6" height="6" />
        ))}
      </g>
    </g>
  );
});

/** The backdrop of the entry page. Decorative: every fact on it is written elsewhere. */
export function CityPlate() {
  const plate = usePlate();
  if (!plate) return null;
  return (
    <svg
      className="city-plate"
      viewBox={`0 0 ${plate.size[0]} ${plate.size[1]}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <PlateMarks plate={plate} full />
    </svg>
  );
}
