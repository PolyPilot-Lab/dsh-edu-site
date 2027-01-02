// Snell's law from water (4/3) to air (1). Angles are in degrees from the normal.
const rad = Math.PI / 180;
export const criticalAngle = Math.asin(3 / 4) / rad;
// The nearest slider tick snaps to the exact limit, not a rounded input to asin.
export const criticalTick = Number(criticalAngle.toFixed(1));

export const snellRatio = (incidence: number) => (4 / 3) * Math.sin(incidence * rad);

export function airAngle(incidence: number) {
  if (incidence > criticalAngle) return null;
  if (incidence === criticalAngle) return 90;
  return Math.asin(snellRatio(incidence)) / rad;
}
