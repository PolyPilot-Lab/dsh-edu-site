// Snell's law for the illustrated air (n = 1) to water (n = 4/3) boundary.
// All displayed angles are measured from the normal in degrees.
export function waterAngle(incidence: number) {
  const rad = Math.PI / 180;
  return Math.asin(0.75 * Math.sin(incidence * rad)) / rad;
}
