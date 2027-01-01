// Shared by the server-rendered first frame and the client script, so the
// static board and the live board never disagree on a single coordinate.

export const A = 0.5;
export const B0 = 2.6;
export const BMIN = 0.9;
export const BMAX = 4.1;
/** f has its inflection point here (f'' = 0.9(x - 2)). */
export const INFLECTION = 2;

export const fx = (x: number) => 0.15 * (x - 2) ** 3 + 0.4 * x + 1.5;
const antiderivative = (x: number) => 0.0375 * (x - 2) ** 4 + 0.2 * x * x + 1.5 * x;
export const area = (a: number, b: number) => antiderivative(b) - antiderivative(a);

// Board space: viewBox 0 0 640 440, origin of the plot at (64, 392).
export const sx = (x: number) => 64 + x * 128;
export const sy = (y: number) => 392 - y * 54;

const r = (n: number) => Math.round(n * 10) / 10;

function trace(from: number, to: number, steps: number) {
  const out: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = from + ((to - from) * i) / steps;
    out.push(`${r(sx(x))} ${r(sy(fx(x)))}`);
  }
  return out;
}

export const curvePath = () => 'M' + trace(0.05, 4.25, 84).join(' L');

export const areaPath = (a: number, b: number) =>
  `M${r(sx(a))} ${sy(0)} L` + trace(a, b, 40).join(' L') + ` L${r(sx(b))} ${sy(0)} Z`;

/** Hand-drawn superellipse loop with a small overlapping tail, like a teacher's circle. */
export function lassoPath(cx: number, cy: number, rx = 34, ry = 26, n = 2.8, points = 48, tiltDeg = -8) {
  const t = (tiltDeg * Math.PI) / 180;
  const cos = Math.cos(t);
  const sin = Math.sin(t);
  const e = 2 / n;
  const cmds: string[] = [];
  for (let i = 0; i <= points + 5; i++) {
    const th = (i / points) * Math.PI * 2 - Math.PI * 0.62;
    const c = Math.cos(th);
    const s = Math.sin(th);
    const grow = 1 + (i / points) * 0.07;
    const x0 = Math.sign(c) * Math.abs(c) ** e * rx * grow;
    const y0 = Math.sign(s) * Math.abs(s) ** e * ry * grow;
    const x = cx + x0 * cos - y0 * sin;
    const y = cy + x0 * sin + y0 * cos;
    cmds.push(`${i ? 'L' : 'M'}${r(x)} ${r(y)}`);
  }
  return cmds.join(' ');
}

/** Where the handwritten note sits relative to the circled point. */
export function notePosition(b: number) {
  const px = sx(b);
  const py = sy(fx(b));
  const x = Math.min(Math.max(px - 188, 24), 420);
  const y = Math.max(py - 86, 150);
  return { x: r(x), y: r(y) };
}

export const INTRO_WORDS = ['把上限', ' b ', '往右拉，', '面积的', '增速', '正好等于', '此刻的', '高度', ' f(b)。'];

export function narrate(b: number): string[] {
  if (b < INFLECTION - 0.12) return ['拐点之前：', '高度', ' f(b) ', '还在涨，', '但涨得', '越来越慢。'];
  if (b > INFLECTION + 0.12) return ['拐点之后：', '高度', '涨得', '越来越快，', '面积', '加速累积。'];
  return [b === INFLECTION ? '正好在' : '接近', '拐点：', '曲线', '由缓', '转陡，', '弯曲方向', '在这里改变。'];
}

export const fmt = (v: number) => v.toFixed(2);
