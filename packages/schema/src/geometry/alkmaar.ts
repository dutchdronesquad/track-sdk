// Metres, centred on the court. The lap and floor dimensions are published by
// Sportpaleis. The radius, banking profile and building envelope are estimates.
export const alkmaarField = { width: 46, height: 42 };
export const alkmaarDimensions = { ...alkmaarField, ceilingHeight: 11 };
// The outer rail fits inside 112 × 66 m at the published court size.
export const alkmaarViewSize = { width: 112, height: 66 };
export const pillarOffset = 24;
const corners = [
  [24, -20.8],
  [38, -10.5],
  [38, 10.5],
  [24, 20.8],
  [-24, 20.8],
  [-38, 10.5],
  [-38, -10.5],
  [-24, -20.8],
];

export const alkmaarNets = {
  height: 7.44,
  panels: [
    ...corners.map((corner, i) => [corner, corners[(i + 1) % corners.length]]),
    // Close the two ends of the court at the columns, inside the outer run.
    ...[-pillarOffset, pillarOffset].map((x) => [
      [x, -20.8],
      [x, 20.8],
    ]),
  ],
};
export const straightAngle = (16 * Math.PI) / 180;
export const lapLength = 250;
export const trackWidth = 8;
export const innerEdge = -0.77;
export const outerEdge = innerEdge + trackWidth;
export const concourseHeight = trackWidth * Math.sin(straightAngle);
const radius = 25;
const halfLap = lapLength / 2;
const straight = halfLap - Math.PI * radius;

/**
 * Sample the model in metres relative to the court centre, with z pointing up.
 * Distance wraps clockwise from the middle of a straight. Across is measured
 * along the slope, increasing outwards. The measuring line is at 0.2 m.
 */
export function bankPoint(distance: number, across: number) {
  const s = ((distance % lapLength) + lapLength) % lapLength;
  const side = s < halfLap ? 1 : -1;
  const t = (s % halfLap) - halfLap / 2;
  const angle = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, t / radius));
  const transition = Math.max(0, Math.min(1, (Math.abs(t) - 17) / 34));
  const slope =
    straightAngle +
    ((42 * Math.PI) / 180 - straightAngle) *
      (1 - transition * transition * (3 - 2 * transition));
  const r = radius + (across - 0.2) * Math.cos(slope);
  return {
    x:
      side *
      (straight / 2 +
        Math.cos(angle) * r -
        Math.max(0, Math.abs(t) - (Math.PI * radius) / 2)),
    y: side * Math.sin(angle) * r,
    z: (across - innerEdge) * Math.sin(slope),
  };
}
