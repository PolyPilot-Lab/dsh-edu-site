// Two full periods, starting at a trough. The four jumps land at 1/8, 3/8,
// 5/8 and 7/8 of the plot width. Return the height in SVG coordinates.
export function waveY(fraction: number, terms: number) {
  const phase = (4 * fraction - 0.5) * Math.PI;
  let sum = 0;
  for (let k = 1; k < terms * 2; k += 2) sum += Math.sin(k * phase) / k;
  return 100 - 64 * (4 / Math.PI) * sum;
}

export function wavePath(terms: number) {
  // Sample more densely as the shortest period decreases.
  const steps = terms <= 3 ? 160 : 640;
  let path = '';
  for (let i = 0; i <= steps; i++) {
    path += (i ? 'L' : 'M') + (640 * i) / steps + ' ' + waveY(i / steps, terms).toFixed(1);
  }
  return path;
}

// The derivative of the odd-harmonic sum first vanishes at phase π/(2N).
// Divide the excess over the upper plateau by the full jump, not its amplitude.
export function firstPeak(terms: number) {
  const fraction = 1 / 8 + 1 / (8 * terms);
  const y = waveY(fraction, terms);
  return { fraction, y, overshoot: (36 - y) * 100 / 128 };
}

// For 4,000 chips, each half percentage point is 20 chips. A 95% detection
// rate and a 5% false alarm rate therefore give integer counts at every step.
export function positives(prevalence: number) {
  const trueCount = 38 * prevalence;
  const falseCount = 2 * (100 - prevalence);
  return { trueCount, falseCount, percent: (100 * trueCount) / (trueCount + falseCount) };
}

// Each snapshot represents the row operation beside it.
export const elimination = [
  { op: '初始增广矩阵', row: -1, values: [2, 2, 2, 12, 2, 3, 1, 11, 3, 5, 1, 16] },
  { op: 'R₁ ← R₁ ÷ 2', row: 0, values: [1, 1, 1, 6, 2, 3, 1, 11, 3, 5, 1, 16] },
  { op: 'R₂ ← R₂ − 2R₁', row: 1, values: [1, 1, 1, 6, 0, 1, -1, -1, 3, 5, 1, 16] },
  { op: 'R₃ ← R₃ − 3R₁', row: 2, values: [1, 1, 1, 6, 0, 1, -1, -1, 0, 2, -2, -2] },
  { op: 'R₃ ← R₃ ÷ 2', row: 2, values: [1, 1, 1, 6, 0, 1, -1, -1, 0, 1, -1, -1] },
  { op: 'R₃ ← R₃ − R₂', row: 2, values: [1, 1, 1, 6, 0, 1, -1, -1, 0, 0, 0, 0] },
  { op: 'R₁ ← R₁ − R₂', row: 0, values: [1, 0, 2, 7, 0, 1, -1, -1, 0, 0, 0, 0] },
];
