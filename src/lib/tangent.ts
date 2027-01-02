// A tilted double well in dimensionless units. Vary the load, not the
// equations used by the drawing, live measurements and answer checker.
export const tangents = [
  {
    goal: 'barrier', load: 0, start: 1.5, scale: 20, zero: 32,
    title: '哪里是势垒顶点？',
    prompt: '拖动蓝点，在两个势阱之间找出不稳定平衡点。小球在这里受力为零，稍微偏离就会滚远。',
    hint: '平衡要求 U′ = 0。势垒顶点还需要 U″ < 0。',
    solution: 'x = 0 处，U′ = 0、U″ = −12。这里是势能极大值点。',
  },
  {
    goal: 'right-well', load: 4.5, start: -.5, scale: 8.5, zero: 69,
    title: '右侧还能困住小球吗？',
    prompt: '向左施加恒力，势能曲线倾斜了。找到右侧势阱内的稳定平衡点，小球稍有偏移就会受到回复力。',
    hint: '在 x > 0 一侧，找一个 U′ = 0 且 U″ > 0 的点。',
    solution: 'x = 1.5 处，U′ = 0、U″ = 15。右侧仍有局部极小值。',
  },
  {
    goal: 'fold', load: 8, start: -2, scale: 5.1, zero: 94,
    title: '右侧势阱在哪里消失？',
    prompt: '继续向左加载，势垒顶点和右侧谷底合并了。找出这个临界点。左侧还有一个普通的稳定平衡点。',
    hint: '平衡方程出现重根。联立 U′ = 0 与 U″ = 0，排除普通极小值。',
    solution: 'U′ = 4(x + 2)(x − 1)²。x = 1 是二重根，势能在这里水平穿过拐点。',
  },
] as const;
export type Challenge = typeof tangents[number];

export const formula = (q: Challenge) => 'U = x⁴ − 6x²' + (q.load ? ' + ' + q.load + 'x' : '');

export function at(q: Challenge, x: number) {
  const y = x ** 4 - 6 * x * x + q.load * x;
  const slope = 4 * x ** 3 - 12 * x + q.load;
  const stiffness = 12 * (x * x - 1);
  const correct = slope === 0 && (q.goal === 'barrier' ? stiffness < 0
    : q.goal === 'right-well' ? x > 0 && stiffness > 0 : stiffness === 0);
  return { y, slope, stiffness, correct };
}

export const px = (x: number) => 260 + x * 104;
export const snapX = (pixel: number) => Math.round((pixel - px(0)) / 26) / 4;
const py = (q: Challenge, energy: number) => q.zero - energy * q.scale;

// Extend the curve past the slider bounds so x = −2 is visibly a minimum
// in the last challenge. Cubic Hermite interpolation on each quarter step
// matches both endpoint slopes and has < 0.005 px error at this scale.
export function curve(q: Challenge) {
  let path = 'M' + px(-2.25) + ' ' + py(q, at(q, -2.25).y);
  for (let x = -2.25; x < 2.25; x += .25) {
    const a = at(q, x);
    const b = at(q, x + .25);
    path += ` C${px(x + 1 / 12)} ${py(q, a.y + a.slope / 12)}` +
      ` ${px(x + 1 / 6)} ${py(q, b.y - b.slope / 12)} ${px(x + .25)} ${py(q, b.y)}`;
  }
  return path;
}

export function construction(q: Challenge, x: number) {
  const { y, slope, stiffness } = at(q, x);
  const cx = px(x), cy = py(q, y);
  const line = `M${px(x - 1)} ${py(q, y - slope)} L${px(x + 1)} ${py(q, y + slope)}`;
  return { cx, cy, line, slope, stiffness };
}
