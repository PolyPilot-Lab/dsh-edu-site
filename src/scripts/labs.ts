const tierOf = () => Number(document.documentElement.dataset.motionTier ?? '3');
const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function setRangeFill(r: HTMLInputElement) {
  const p = ((Number(r.value) - Number(r.min)) / (Number(r.max) - Number(r.min))) * 100;
  r.style.setProperty('--p', `${p}%`);
}

function mountTabs(onShow: (id: string) => void) {
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('.lab-tab')];
  tabs.forEach((tab) =>
    tab.addEventListener('click', () => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        document.getElementById(t.getAttribute('aria-controls')!)!.hidden = !on;
      });
      onShow(tab.getAttribute('aria-controls')!);
    }),
  );
}

function mountFourier() {
  const canvas = document.getElementById('fourierCanvas') as HTMLCanvasElement;
  const range = document.getElementById('fourierN') as HTMLInputElement;
  const out = document.getElementById('fourierOut')!;
  const ctx = canvas.getContext('2d')!;
  const live = tierOf() >= 2;
  let n = Number(range.value);
  let grow = 1; // amplitude of the newest harmonic while it fades in
  let phase = 0;
  let visible = false;
  let raf = 0;
  let last = 0;

  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const draw = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const mid = h / 2;
    const amp = h * 0.3;
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1;
    ctx.strokeStyle = css('--hairline');
    ctx.beginPath();
    ctx.moveTo(0, mid);
    ctx.lineTo(w, mid);
    ctx.stroke();

    const T = (px: number) => (px / w) * Math.PI * 4 + phase;
    // target square wave
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = css('--ink-3');
    ctx.beginPath();
    for (let px = 0; px <= w; px += 1) {
      const v = Math.sign(Math.sin(T(px))) || 1;
      const y = mid - v * amp;
      px ? ctx.lineTo(px, y) : ctx.moveTo(px, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // newest harmonic, faint
    const kN = 2 * n - 1;
    ctx.strokeStyle = css('--amber');
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let px = 0; px <= w; px += 2) {
      const y = mid - ((4 / Math.PI) * Math.sin(kN * T(px))) / kN * amp * grow;
      px ? ctx.lineTo(px, y) : ctx.moveTo(px, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    // partial sum
    ctx.strokeStyle = css('--accent');
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let px = 0; px <= w; px += 1) {
      const t = T(px);
      let s = 0;
      for (let k = 1; k <= n; k++) {
        const m = 2 * k - 1;
        s += (Math.sin(m * t) / m) * (k === n ? grow : 1);
      }
      const y = mid - (4 / Math.PI) * s * amp;
      px ? ctx.lineTo(px, y) : ctx.moveTo(px, y);
    }
    ctx.stroke();
  };

  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (grow < 1) grow = Math.min(1, grow + dt * 3.5);
    if (live && tierOf() === 3) phase += dt * 0.35;
    draw();
    if (visible && (grow < 1 || tierOf() === 3)) raf = requestAnimationFrame(loop);
    else raf = 0;
  };
  const kick = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(loop); } };

  range.addEventListener('input', () => {
    const next = Number(range.value);
    if (next > n && live) grow = 0;
    n = next;
    out.textContent = `N = ${n}`;
    setRangeFill(range);
    live ? kick() : draw();
  });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(canvas);
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  addEventListener('resize', () => { size(); draw(); }, { passive: true });
  return () => { size(); draw(); kick(); };
}

function mountBayes() {
  const q = (id: string) => document.getElementById(id)!;
  const prev = q('bPrev') as HTMLInputElement;
  const sens = q('bSens') as HTMLInputElement;
  const spec = q('bSpec') as HTMLInputElement;
  const update = () => {
    const p = Number(prev.value) / 100;
    const se = Number(sens.value) / 100;
    const sp = Number(spec.value) / 100;
    const tp = p * se;
    const fp = (1 - p) * (1 - sp);
    q('bSick').style.flexBasis = `${p * 100}%`;
    q('bWell').style.flexBasis = `${(1 - p) * 100}%`;
    q('bTP').style.flexBasis = `${se * 100}%`;
    q('bFN').style.flexBasis = `${(1 - se) * 100}%`;
    q('bFP').style.flexBasis = `${(1 - sp) * 100}%`;
    q('bTN').style.flexBasis = `${sp * 100}%`;
    q('bayesPost').textContent = `${((tp / (tp + fp)) * 100).toFixed(1)}%`;
    q('bPrevOut').textContent = `${+prev.value}%`;
    q('bSensOut').textContent = `${+sens.value}%`;
    q('bSpecOut').textContent = `${+spec.value}%`;
    [prev, sens, spec].forEach(setRangeFill);
  };
  [prev, sens, spec].forEach((r) => r.addEventListener('input', update));
  update();
}

type Step = { m: number[][]; op: string; rows: number[]; pivot?: [number, number] };
const STEPS: Step[] = [
  { m: [[1, 1, 1, 6], [2, 3, 1, 11], [1, 2, 3, 14]], op: '初始：x+y+z=6，2x+3y+z=11，x+2y+3z=14', rows: [] },
  { m: [[1, 1, 1, 6], [0, 1, -1, -1], [1, 2, 3, 14]], op: 'R₂ ← R₂ − 2R₁', rows: [1], pivot: [0, 0] },
  { m: [[1, 1, 1, 6], [0, 1, -1, -1], [0, 1, 2, 8]], op: 'R₃ ← R₃ − R₁', rows: [2], pivot: [0, 0] },
  { m: [[1, 1, 1, 6], [0, 1, -1, -1], [0, 0, 3, 9]], op: 'R₃ ← R₃ − R₂', rows: [2], pivot: [1, 1] },
  { m: [[1, 1, 1, 6], [0, 1, -1, -1], [0, 0, 1, 3]], op: 'R₃ ← R₃ ÷ 3', rows: [2], pivot: [2, 2] },
  { m: [[1, 1, 1, 6], [0, 1, 0, 2], [0, 0, 1, 3]], op: 'R₂ ← R₂ + R₃', rows: [1], pivot: [2, 2] },
  { m: [[1, 0, 0, 1], [0, 1, 0, 2], [0, 0, 1, 3]], op: 'R₁ ← R₁ − R₂ − R₃  →  x=1, y=2, z=3', rows: [0], pivot: [1, 1] },
];

function mountMatrix() {
  const box = document.getElementById('matrix')!;
  const op = document.getElementById('matrixOp')!;
  let k = 0;
  const render = () => {
    const s = STEPS[k];
    const cells: string[] = [];
    s.m.forEach((row, r) => {
      row.forEach((v, c) => {
        if (c === 3) cells.push('<span class="bar"></span>');
        const cls = ['cell'];
        if (s.rows.includes(r)) cls.push('row-hot');
        if (s.pivot && s.pivot[0] === r && s.pivot[1] === c) cls.push('pivot');
        cells.push(`<span class="${cls.join(' ')}">${v}</span>`);
      });
    });
    box.innerHTML = cells.join('');
    op.textContent = `${k}/${STEPS.length - 1} · ${s.op}`;
    (document.getElementById('matrixPrev') as HTMLButtonElement).disabled = k === 0;
    (document.getElementById('matrixNext') as HTMLButtonElement).textContent = k === STEPS.length - 1 ? '重来 ↺' : '下一步 →';
  };
  document.getElementById('matrixPrev')!.addEventListener('click', () => { k = Math.max(0, k - 1); render(); });
  document.getElementById('matrixNext')!.addEventListener('click', () => { k = k === STEPS.length - 1 ? 0 : k + 1; render(); });
  render();
}

export function mountLabs() {
  if (!document.getElementById('fourierCanvas')) return;
  const showFourier = mountFourier();
  mountBayes();
  mountMatrix();
  setRangeFill(document.getElementById('fourierN') as HTMLInputElement);
  showFourier();
  mountTabs((id) => { if (id === 'lab-fourier') showFourier(); });
}
