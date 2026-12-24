import { memo, useMemo } from "react";
import { usePlate, type Plate } from "./plate";

const STEPS = [1, 2, 3, 4, 5, 6, 7.5];

/** Cairo's water, roads, residents and hospitals, as marks inside an svg. */
export const PlateMarks = memo(function PlateMarks({
  plate,
  full = false,
  mark = 3,
}: {
  plate: Plate;
  full?: boolean;
  /** Half the side of a hospital square, in plate units. */
  mark?: number;
}) {
  // A round-capped line of no length is a dot, so a few paths stand for 1,383 circles.
  const people = useMemo(
    () =>
      STEPS.map((step, i) => {
        const from = STEPS[i - 1] ?? 0;
        const dots = plate.people.filter(([, , r]) => r > from && r <= step);
        return { step, d: dots.map(([x, y]) => `M${x} ${y}h0`).join("") };
      }),
    [plate],
  );
  const side = mark * 2;
  return (
    <g className="plate-marks" fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path className="plate-water" fillRule="evenodd" d={plate.water} />
      <g className="plate-people">
        {people.map((p) => (
          <path key={p.step} d={p.d} strokeWidth={p.step * 2} />
        ))}
      </g>
      {full && <path className="plate-tertiary" d={plate.roads.tertiary} />}
      {(["secondary", "primary", "motorway"] as const).map((k) => (
        <g key={k}>
          <path className={`plate-casing plate-${k}`} d={plate.roads[k]} />
          <path className={`plate-line plate-${k}`} d={plate.roads[k]} />
        </g>
      ))}
      <path
        className="plate-hospitals"
        d={plate.hospitals
          .map(([x, y]) => `M${x - mark} ${y - mark}h${side}v${side}h${-side}z`)
          .join("")}
      />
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
