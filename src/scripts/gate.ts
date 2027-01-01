// A tiny arithmetic parser for the closed-book demo: numbers, x, + - * / ^,
// parentheses and implicit multiplication such as 2x or 3(x+2).
type Tok = { k: 'n'; v: number } | { k: 'x' } | { k: 'op'; v: string };

function lex(src: string): Tok[] {
  const s = src.replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').toLowerCase();
  const out: Tok[] = [];
  for (let i = 0; i < s.length; ) {
    const c = s[i];
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      out.push({ k: 'n', v: Number(s.slice(i, j)) });
      i = j;
    } else if (c === 'x') { out.push({ k: 'x' }); i++; }
    else if ('+-*/^()'.includes(c)) { out.push({ k: 'op', v: c }); i++; }
    else throw new Error(c);
  }
  // Insert implicit '*' between value-ish neighbours: 2x, 2(, x(, )x, )(, )2
  const res: Tok[] = [];
  out.forEach((t, i) => {
    const p = out[i - 1];
    const pEnds = p && (p.k === 'n' || p.k === 'x' || (p.k === 'op' && p.v === ')'));
    const tStarts = t.k === 'n' || t.k === 'x' || (t.k === 'op' && t.v === '(');
    if (pEnds && tStarts) res.push({ k: 'op', v: '*' });
    res.push(t);
  });
  return res;
}

export function compile(src: string): (x: number) => number {
  const t = lex(src);
  let i = 0;
  const peek = () => t[i];
  const isOp = (v: string) => peek()?.k === 'op' && (peek() as { v: string }).v === v;
  const expr = (): ((x: number) => number) => {
    let l = term();
    while (isOp('+') || isOp('-')) {
      const op = (t[i++] as { v: string }).v;
      const a = l, b = term();
      l = op === '+' ? (x) => a(x) + b(x) : (x) => a(x) - b(x);
    }
    return l;
  };
  const term = (): ((x: number) => number) => {
    let l = unary();
    while (isOp('*') || isOp('/')) {
      const op = (t[i++] as { v: string }).v;
      const a = l, b = unary();
      l = op === '*' ? (x) => a(x) * b(x) : (x) => a(x) / b(x);
    }
    return l;
  };
  const unary = (): ((x: number) => number) => {
    if (isOp('-')) { i++; const a = unary(); return (x) => -a(x); }
    if (isOp('+')) { i++; return unary(); }
    return power();
  };
  const power = (): ((x: number) => number) => {
    const base = atom();
    if (isOp('^')) { i++; const e = unary(); return (x) => base(x) ** e(x); }
    return base;
  };
  const atom = (): ((x: number) => number) => {
    const tk = t[i++];
    if (!tk) throw new Error('end');
    if (tk.k === 'n') return () => tk.v;
    if (tk.k === 'x') return (x) => x;
    if (tk.v === '(') { const e = expr(); if (!isOp(')')) throw new Error(')'); i++; return e; }
    throw new Error(tk.v);
  };
  const f = expr();
  if (i !== t.length) throw new Error('trailing');
  return f;
}

export function mountGate() {
  const form = document.getElementById('gateQuiz') as HTMLFormElement | null;
  if (!form) return;
  const input = document.getElementById('gateInput') as HTMLInputElement;
  const fb = document.getElementById('gateFb')!;
  const tag = document.getElementById('gateTag')!;
  const line = document.getElementById('rhythmLine') as unknown as SVGPathElement;
  const nodes = [...document.querySelectorAll<SVGCircleElement>('.rhythm-node')];
  const target = (x: number) => x + 4;
  const samples = [-3.7, -1, 0.5, 2, 5.3];

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let f: (x: number) => number;
    try {
      f = compile(input.value);
    } catch {
      fb.className = 'fb bad';
      fb.textContent = '没看懂这个式子，试试 x+4 这样的写法。';
      return;
    }
    const miss = samples.find((x) => Math.abs(f(x) - target(x)) > 1e-9);
    if (miss !== undefined) {
      fb.className = 'fb bad';
      fb.textContent = `还不对：x = ${miss} 时你的式子得 ${+f(miss).toFixed(3)}，应为 ${+target(miss).toFixed(3)}。`;
      form.classList.remove('shake');
      void form.offsetWidth;
      form.classList.add('shake');
      return;
    }
    fb.className = 'fb good';
    fb.textContent = '恒等成立。原题的「受助」标记已清除，间隔复测已排期。';
    tag.className = 'tag green';
    tag.textContent = '✓ 独立过';
    (navigator as Navigator & { vibrate?: (n: number) => boolean }).vibrate?.(10);
    line.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 900, easing: 'cubic-bezier(0.22,1,0.36,1)', fill: 'forwards' });
    nodes.forEach((n, k) => setTimeout(() => n.classList.add('lit'), 120 + k * 230));
  });
}
