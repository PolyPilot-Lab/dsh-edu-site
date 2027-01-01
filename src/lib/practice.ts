// Each sketch uses the same bounds and polynomial as its question.
export const variants = [
  { start: 0, end: 2, formula: '3x²', f: (x: number) => 3 * x * x,
    choices: [4, 8, 12], answer: 8, hint: '3x² 的一个原函数是 x³。把上、下限分别代入，再相减。' },
  { start: 1, end: 3, formula: '(2x + 1)', f: (x: number) => 2 * x + 1,
    choices: [10, 8, 12], answer: 10, hint: '这是一个梯形。两条平行边的长度分别是 f(1) 和 f(3)。' },
  { start: 0, end: 2, formula: '(4 − x)', f: (x: number) => 4 - x,
    choices: [4, 8, 6], answer: 6, hint: '从宽 2、高 4 的矩形面积里减去上方三角形的面积。' },
];

export function sketch({ start, end, f }: typeof variants[number]) {
  const left = 26 + 200 * start / end;
  const height = 120 / Math.max(f(start), f(end));
  const line = Array.from({ length: 61 }, (_, i) => {
    const x = end * i / 60;
    return (26 + 200 * i / 60).toFixed(1) + ' ' + (163 - height * f(x)).toFixed(1);
  });
  const trace = line.slice(60 * start / end).join(' L');
  return { left, rightY: 163 - height * f(end), curve: 'M' + line.join(' L'), area: 'M' + left + ' 163 L' + trace + ' V163Z' };
}

// A hint or a wrong choice affects this attempt even if the next click is correct.
export type Attempt = 'fresh' | 'missed' | 'hinted' | 'assisted' | 'independent';

export function evaluate(previous: Attempt, action: 'hint' | 'wrong' | 'correct'): Attempt {
  if (previous === 'independent' || previous === 'assisted') return previous;
  if (action === 'hint') return 'hinted';
  if (action === 'wrong') return previous === 'hinted' ? 'hinted' : 'missed';
  return previous === 'fresh' ? 'independent' : 'assisted';
}
