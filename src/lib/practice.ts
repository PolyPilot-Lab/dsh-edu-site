// Each sketch uses the same bounds and polynomial as its question.
export const variants = [
  { start: 0, end: 3, formula: '3x²', f: (x: number) => 3 * x * x,
    answer: 27, hint: '3x² 的一个原函数是 x³。把上、下限分别代入，再相减。' },
  { start: 1, end: 3, formula: '(2x + 1)', f: (x: number) => 2 * x + 1,
    answer: 10, hint: '这是一个梯形。两条平行边的长度分别是 f(1) 和 f(3)。' },
  { start: 0, end: 2, formula: '(4 − x)', f: (x: number) => 4 - x,
    answer: 6, hint: '从宽 2、高 4 的矩形面积里减去上方三角形的面积。' },
];

type Variant = typeof variants[number];

export function integral({ start, end, formula }: Variant) {
  return `∫${'₀₁'[start]}${'⁰¹²³'[end]} ${formula} dx`;
}

// The descending line occupies the top left, so reserve space beside it for the
// expression. Only the x scale changes. Tick labels and strokes stay full size.
export function sketch({ start, end, f }: Variant) {
  const descending = f(0) > f(end);
  const origin = descending ? 237 : 45;
  const x = (v: number) => origin + (435 - origin) * v / end;
  const y = (v: number) => 239 - 186 * f(v) / Math.max(f(0), f(end));
  const point = (v: number) => ({ x: x(v), y: y(v), label: v, height: f(v) });
  const ticks = Array.from({ length: end + 1 }, (_, i) => point(i));

  // A quadratic Bézier with this midpoint is exact for each preset, including
  // the two straight lines. Reuse the same curve for the shaded interval.
  function segment(a: number, b: number) {
    const mid = (a + b) / 2;
    const controlY = 2 * y(mid) - (y(a) + y(b)) / 2;
    return `M${x(a)} ${y(a)} Q${x(mid)} ${controlY} ${x(b)} ${y(b)}`;
  }
  return {
    origin, descending, ticks,
    // For the first retest f(3) equals the integral. Label intermediate ticks only.
    heights: start === 0 && !descending ? ticks.slice(1, end) : [ticks[start], ticks[end]],
    curve: segment(0, end),
    extension: segment(end, end * 1.1),
    area: segment(start, end) + `V239 H${x(start)}Z`,
    rightY: y(end),
  };
}

// Keep the student's decimal digits exact. Converting to Number would count
// 27.0000000000000001 as 27. Only normalize full-width digits and punctuation.
export function checkAnswer(raw: string, answer: number): 'invalid' | 'correct' | 'wrong' {
  if (typeof raw !== 'string' || !Number.isFinite(answer)) return 'invalid';
  const text = raw.trim().replace(/[０-９＋－．]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  if (!/^[+-]?(?:\d+|\d*\.\d+)$/.test(text)) return 'invalid';

  const [whole, fraction = ''] = text.replace(/^[+-]?0*/, '').split('.');
  const [expected, decimals = ''] = Math.abs(answer).toString().split('.');
  if (answer !== 0 && text.startsWith('-') !== (answer < 0)) return 'wrong';
  if ((whole || '0') !== expected || !fraction.startsWith(decimals)) return 'wrong';
  return /^0*$/.test(fraction.slice(decimals.length)) ? 'correct' : 'wrong';
}

// A hint or a wrong answer affects this attempt even if the next submission is correct.
export type Attempt = 'fresh' | 'missed' | 'hinted' | 'assisted' | 'independent';

export function evaluate(previous: Attempt, action: 'hint' | 'wrong' | 'correct'): Attempt {
  if (previous === 'independent' || previous === 'assisted') return previous;
  if (action === 'hint') return 'hinted';
  if (action === 'wrong') return previous === 'hinted' ? 'hinted' : 'missed';
  return previous === 'fresh' ? 'independent' : 'assisted';
}
