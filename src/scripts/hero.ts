import gsap from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { A, B0, BMAX, BMIN, INTRO_WORDS, area, areaPath, fmt, fx, lassoPath, narrate, notePosition, sx, sy } from '../lib/curve';
import { ripple } from './dots';

gsap.registerPlugin(DrawSVGPlugin);

const easeInk = 'power3.out';
const root = document.documentElement;
const tier = () => Number(root.dataset.motionTier ?? '3');

function $<T extends Element>(id: string) {
  return document.getElementById(id) as unknown as T;
}

export function mountHero() {
  const board = $<HTMLElement>('heroBoard');
  if (!board) return;
  const slider = $<HTMLInputElement>('bSlider');
  const controls = $<HTMLElement>('heroControls');
  const words = $<HTMLElement>('heroWords');
  const replay = $<HTMLButtonElement>('heroReplay');
  const el = {
    area: $<SVGPathElement>('areaPath'),
    areaRect: $<SVGRectElement>('areaRect'),
    guideB: $<SVGLineElement>('guideB'),
    curve: $<SVGPathElement>('curvePath'),
    integral: $<SVGPathElement>('integralPath'),
    limA: $<SVGTextElement>('limA'),
    limB: $<SVGTextElement>('limB'),
    wipe: $<SVGRectElement>('wipeRect'),
    val: $<SVGTSpanElement>('valText'),
    pt: $<SVGCircleElement>('pt'),
    lasso: $<SVGPathElement>('lasso'),
    note: $<SVGGElement>('note'),
    nib: $<SVGGElement>('nib'),
    bLabel: $<SVGTextElement>('bLabel'),
    formula: $<SVGTextElement>('formulaText'),
    sparks: $<SVGGElement>('sparks'),
    bloom: $<HTMLElement>('heroBloom'),
    bOut: $<HTMLElement>('bReadout'),
    areaOut: $<HTMLElement>('areaReadout'),
    fbOut: $<HTMLElement>('fbReadout'),
  };

  let segment = '';
  let tl: gsap.core.Timeline | null = null;

  function setWords(list: string[], lit: number) {
    words.replaceChildren(...list.map((w, i) => {
      const s = document.createElement('span');
      s.className = 'w' + (i < lit ? ' on' : '');
      s.textContent = w;
      return s;
    }));
  }

  function sweepWords() {
    const spans = [...words.querySelectorAll<HTMLElement>('.w')];
    spans.forEach((s) => s.classList.remove('on', 'now'));
    gsap.to({}, {
      duration: spans.length * 0.06,
      ease: 'none',
      onUpdate() {
        const k = Math.floor(this.progress() * spans.length);
        spans.forEach((s, i) => {
          s.classList.toggle('on', i < k);
          s.classList.toggle('now', i === k && k < spans.length);
        });
      },
      onComplete: () => spans.forEach((s) => { s.classList.add('on'); s.classList.remove('now'); }),
    });
  }

  function setB(next: number, fromUser = false) {
    // Let the range input clamp and round board drags to the same step as keyboard input.
    slider.value = String(next);
    const b = slider.valueAsNumber;
    const px = sx(b);
    const py = sy(fx(b));
    const v = area(A, b);
    el.area.setAttribute('d', areaPath(A, b));
    el.guideB.setAttribute('x1', String(px));
    el.guideB.setAttribute('x2', String(px));
    el.guideB.setAttribute('y2', String(py));
    el.pt.setAttribute('cx', String(px));
    el.pt.setAttribute('cy', String(py));
    el.lasso.setAttribute('d', lassoPath(px, py));
    const n = notePosition(b);
    el.note.setAttribute('transform', `translate(${n.x} ${n.y})`);
    el.bLabel.setAttribute('x', String(px - 5));
    el.val.textContent = fmt(v);
    el.bOut.textContent = fmt(b);
    el.areaOut.textContent = `面积 ${fmt(v)}`;
    el.fbOut.textContent = `f(b) ${fmt(fx(b))}`;
    slider.style.setProperty('--p', `${((b - BMIN) / (BMAX - BMIN)) * 100}%`);
    if (fromUser) {
      const list = narrate(b);
      const key = list.join('');
      if (key !== segment) {
        segment = key;
        const animate = tier() > 0;
        setWords(list, animate ? 0 : list.length);
        if (animate) sweepWords();
      }
    }
  }

  function takeOver() {
    if (!tl) return;
    // Settle transforms without firing the intro's value, caption or particle callbacks.
    tl.progress(1, true).kill();
    tl = null;
    controls.classList.remove('pulse');
    finish();
  }
  const userMove = () => {
    const next = slider.valueAsNumber;
    takeOver();
    setB(next, true);
  };
  slider.addEventListener('input', userMove);
  slider.addEventListener('pointerdown', userMove);

  // Drag directly on the board too: horizontal position maps to b.
  const svg = board.querySelector('svg')!;
  let dragging = false;
  const boardToB = (e: PointerEvent) => {
    const r = svg.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 640;
    return (x - 64) / 128;
  };
  svg.addEventListener('pointerdown', (e) => {
    const y = ((e.clientY - svg.getBoundingClientRect().top) / svg.getBoundingClientRect().height) * 440;
    if (y < 130 || !e.isPrimary || e.button !== 0) return;
    takeOver();
    dragging = true;
    svg.setPointerCapture(e.pointerId);
    setB(boardToB(e), true);
    ripple(e.clientX, e.clientY);
  });
  svg.addEventListener('pointermove', (e) => { if (dragging) setB(boardToB(e), true); });
  const stop = () => { dragging = false; };
  svg.addEventListener('pointerup', stop);
  svg.addEventListener('pointercancel', stop);

  function finish() {
    gsap.set([el.curve, el.integral, el.lasso], { drawSVG: '100%' });
    gsap.set(el.wipe, { attr: { width: 460 } });
    gsap.set(el.areaRect, { attr: { x: 0, width: 640 } });
    gsap.set([el.limA, el.limB, el.pt, el.note, el.guideB, el.area], { opacity: 1 });
    gsap.set(el.nib, { opacity: 0 });
    setWords(INTRO_WORDS, INTRO_WORDS.length);
  }

  if (tier() === 0) {
    finish();
    return;
  }

  const val = area(A, B0);
  const counter = { v: 0 };
  const intLen = el.integral.getTotalLength();
  const nibPos = { x: 0, y: 0 };
  const nibAt = (x: number, y: number) => {
    nibPos.x = x;
    nibPos.y = y;
    el.nib.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  };
  const light = tier() === 1;
  const textEnd = () => {
    const bb = el.formula.getBBox();
    return bb.x + bb.width;
  };
  const ptOnScreen = () => {
    const m = el.pt.getScreenCTM();
    const p = svg.createSVGPoint();
    p.x = Number(el.pt.getAttribute('cx'));
    p.y = Number(el.pt.getAttribute('cy'));
    return m ? p.matrixTransform(m) : { x: 0, y: 0 };
  };

  // A burst of red ink flecks where the teacher's circle snaps shut.
  function burst() {
    const cx = Number(el.pt.getAttribute('cx'));
    const cy = Number(el.pt.getAttribute('cy'));
    el.sparks.replaceChildren();
    for (let i = 0; i < 14; i++) {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', String(cx));
      c.setAttribute('cy', String(cy));
      c.setAttribute('r', String(1.6 + Math.random() * 2.4));
      el.sparks.appendChild(c);
      const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
      const d = 44 + Math.random() * 46;
      gsap.fromTo(c, { x: 0, y: 0, opacity: 1 }, { x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: 0, duration: 0.7 + Math.random() * 0.3, ease: 'expo.out' });
    }
    const s = ptOnScreen();
    ripple(s.x, s.y);
  }

  function build() {
    const tl = gsap.timeline({
      defaults: { ease: easeInk },
    });
    tl.call(() => { setB(B0); setWords(INTRO_WORDS, 0); segment = ''; }, [], 0)
      .set([el.curve, el.integral, el.lasso], { drawSVG: '0%' }, 0)
      .set(el.wipe, { attr: { width: 0 } }, 0)
      .set(el.areaRect, { attr: { x: sx(A), width: 0 } }, 0)
      .set([el.limA, el.limB, el.pt, el.note, el.guideB], { opacity: 0 }, 0)
      .set(el.note, { scale: 0.86, transformOrigin: '0% 100%' }, 0)
      .set(el.lasso, { scale: 1.12, transformOrigin: '50% 50%' }, 0)
      .set(el.nib, { opacity: light ? 0 : 1 }, 0)
      .set('.brush-bg', { scaleX: 0 }, 0);

    if (!light) {
      tl.fromTo(el.bloom, { scale: 0.35, opacity: 0 }, { scale: 1.15, opacity: 1, duration: 0.9, ease: 'expo.out' }, 0)
        .to(el.bloom, { scale: 1, opacity: 0.75, duration: 1.2, ease: 'sine.inOut' }, 0.9);
      tl.fromTo(board, { rotationX: 9, rotationY: -6, y: 18, transformPerspective: 1400 },
        { rotationX: 0, rotationY: 0, y: 0, duration: 0.9, ease: 'expo.out' }, 0);
      tl.fromTo('.hero-title .line', { y: 12, opacity: 0.82 },
        { y: 0, opacity: 1, duration: 0.32, stagger: 0.05, ease: 'power2.out' }, 0.04);
    }

    // 120ms: the integral sign is written, nib riding the stroke.
    const pen = { p: 0 };
    tl.to(el.integral, { drawSVG: '100%', duration: 0.16 }, 0.12)
      .to(pen, {
        p: 1, duration: 0.16, ease: easeInk,
        onUpdate: () => { const q = el.integral.getPointAtLength(pen.p * intLen); nibAt(q.x, q.y); },
      }, 0.12)
      .to([el.limB, el.limA], { opacity: 1, duration: 0.12, stagger: 0.05 }, 0.22);

    // 260ms: "f(x) dx = …" wiped in left to right, nib on the wipe edge.
    const wipe = { w: 0 };
    const end = textEnd();
    tl.to(wipe, {
      w: end - 118 + 6, duration: 0.42, ease: 'power1.inOut',
      onUpdate: () => {
        el.wipe.setAttribute('width', String(wipe.w));
        nibAt(Math.min(118 + wipe.w, end), 96 + Math.sin(wipe.w / 9) * 7);
      },
      onComplete: () => el.wipe.setAttribute('width', '460'),
    }, 0.26);

    // 240ms: curve, area and the running value.
    tl.to(el.curve, { drawSVG: '100%', duration: 0.5 }, 0.24)
      .to(el.areaRect, { attr: { width: sx(B0) - sx(A) }, duration: 0.46 }, 0.34)
      .to(el.guideB, { opacity: 1, duration: 0.2 }, 0.62)
      .to(counter, { v: val, duration: 0.5, onUpdate: () => { el.val.textContent = fmt(counter.v); } }, 0.3);

    // 320–920ms: word-level narration lights up.
    INTRO_WORDS.forEach((_, i) => {
      tl.call(() => {
        const spans = words.querySelectorAll('.w');
        spans.forEach((s, j) => { s.classList.toggle('on', j <= i); s.classList.toggle('now', j === i); });
      }, [], 0.32 + i * 0.068);
    });
    tl.call(() => words.querySelectorAll('.w').forEach((s) => s.classList.remove('now')), [], 0.32 + INTRO_WORDS.length * 0.068);

    // 620ms: the teacher's red circle snaps around (b, f(b)).
    tl.to(el.pt, { opacity: 1, duration: 0.12 }, 0.6)
      .to(el.lasso, { drawSVG: '100%', duration: 0.26, ease: 'power2.inOut' }, 0.62)
      .to(el.lasso, { scale: 1, duration: 0.3, ease: 'back.out(2.4)' }, 0.86)
      .call(() => { if (!light) burst(); }, [], 0.88)
      .to(el.note, { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2)' }, 0.8)
      .to('.brush-bg', { scaleX: 1, duration: 0.3, ease: 'power2.out' }, 0.78)
      .to(el.nib, { opacity: 0, duration: 0.3 }, 0.98)
      .to(nibPos, { x: '+=10', y: '-=12', duration: 0.3, onUpdate: () => nibAt(nibPos.x, nibPos.y) }, 0.98)
      .call(() => { el.areaRect.setAttribute('x', '0'); el.areaRect.setAttribute('width', '640'); }, [], 1.0)
      .call(() => controls.classList.add('pulse'), [], 1.0);
    if (!light) {
      const p = { v: B0 };
      tl.to(p, {
        v: B0 + 0.35, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: 1,
        onUpdate: () => setB(p.v),
      }, 1.5);
    }
    return tl;
  }

  tl = build();

  replay.hidden = false;
  replay.addEventListener('click', () => {
    controls.classList.remove('pulse');
    tl?.kill();
    tl = build();
  });

  // Subtle 3D tilt follows the pointer on capable desktops, after the intro settles.
  if (tier() === 3 && matchMedia('(pointer: fine)').matches) {
    const rx = gsap.quickTo(board, 'rotationX', { duration: 0.8, ease: 'power3.out' });
    const ry = gsap.quickTo(board, 'rotationY', { duration: 0.8, ease: 'power3.out' });
    const hero = board.closest('.hero') as HTMLElement;
    hero.addEventListener('pointermove', (e) => {
      if (tl?.isActive() || dragging) return;
      const r = board.getBoundingClientRect();
      const nx = (e.clientX - (r.left + r.width / 2)) / innerWidth;
      const ny = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      ry(nx * 7);
      rx(-ny * 5);
    });
    hero.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }
}
