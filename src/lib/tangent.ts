// All challenges use exact quarter-unit steps. The same polynomial drives the
// curve, the tangent and the check, independently of screen dimensions.
export const tangents = [
  { a: 1, b: -1, c: 1, start: 1.5, slope: 0, formula: 'x² − x + 1', derivative: '2x − 1' },
  { a: -1, b: 0, c: 7, start: 0.75, slope: 2, formula: '7 − x²', derivative: '−2x' },
  { a: 1, b: 1, c: 1, start: -0.5, slope: -2, formula: 'x² + x + 1', derivative: '2x + 1' },
];
type Challenge = typeof tangents[number];

export function at(q: Challenge, x: number) {
  const y = q.a * x * x + q.b * x + q.c;
  const slope = 2 * q.a * x + q.b;
  return { y, slope, correct: slope === q.slope };
}

export const px = (x: number) => 260 + x * 104;
export const snapX = (pixel: number) => Math.round((pixel - px(0)) / 26) / 4;
const py = (y: number) => 236 - y * 29;

export function curve(q: Challenge) {
  const left = at(q, -2);
  const right = at(q, 2);
  // The quadratic Bézier's control point is the intersection of the two endpoint tangents.
  return `M${px(-2)} ${py(left.y)} Q${px(0)} ${py(left.y + 2 * left.slope)} ${px(2)} ${py(right.y)}`;
}

export function construction(q: Challenge, x: number) {
  const { y, slope } = at(q, x);
  const line = (m: number) => `M${px(x - 2)} ${py(y - 2 * m)} L${px(x + 2)} ${py(y + 2 * m)}`;
  return { cx: px(x), cy: py(y), line: line(slope), target: line(q.slope) };
}
