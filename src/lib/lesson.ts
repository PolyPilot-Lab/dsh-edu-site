// A(x) = ∫₀ˣ 3t² dt = x³. Keep all SVG geometry in the same fixed coordinate system.
export const X = (x: number) => 48 + 220 * x;
export const Y = (x: number) => 251 - 51 * x * x;
export const fmt = (n: number, digits = 3) => String(Number(n.toFixed(digits)));

export function arc(start: number, end: number) {
  // A quadratic Bézier through the vertex and tangent at each end.
  return `M${X(start)} ${Y(start)} Q${X((start + end) / 2)} ${251 - 51 * start * end} ${X(end)} ${Y(end)}`;
}

export function areaPath(start: number, end: number) {
  return `${arc(start, end)} V251 H${X(start)} Z`;
}

// Same midpoint rule as the integral lab in the DSH-EDU client.
export function midpoint(b: number, count: number) {
  const width = b / count;
  let estimate = 0;
  const bars = Array.from({ length: count }, (_, i) => {
    const center = (i + 0.5) * width;
    estimate += 3 * center ** 2 * width;
    return { x: X(i * width), y: Y(center), width: width * 220, height: 251 - Y(center) };
  });
  return { bars, estimate };
}
