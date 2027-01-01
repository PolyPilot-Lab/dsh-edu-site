/** Dot-grid desk paper behind the hero; dots near the pointer swell, and ink "ripples" sweep across it. */
type Ripple = { x: number; y: number; t0: number };

let rippleAt: ((clientX: number, clientY: number) => void) | null = null;
export const ripple = (clientX: number, clientY: number) => rippleAt?.(clientX, clientY);

export function mountDeskDots(canvas: HTMLCanvasElement, host: HTMLElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const root = document.documentElement;
  const tier = Number(root.dataset.motionTier ?? '3');
  const follow = tier === 3;
  const step = 28;
  const SPEED = 1500; // px per second
  const LIFE = 1.5; // seconds
  let w = 0;
  let h = 0;
  let raf = 0;
  let visible = true;
  const pointer = { x: -999, y: -999, tx: -999, ty: -999 };
  const ripples: Ripple[] = [];
  let base = '';
  let hot = '';
  let red = '';

  const readColors = () => {
    const cs = getComputedStyle(root);
    base = cs.getPropertyValue('--dot').trim();
    hot = cs.getPropertyValue('--dot-hot').trim();
    red = cs.getPropertyValue('--red').trim();
  };

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    w = r.width;
    h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(performance.now());
  };

  function draw(now: number) {
    pointer.x += (pointer.tx - pointer.x) * 0.18;
    pointer.y += (pointer.ty - pointer.y) * 0.18;
    for (let i = ripples.length - 1; i >= 0; i--) if ((now - ripples[i].t0) / 1000 > LIFE) ripples.splice(i, 1);
    ctx!.clearRect(0, 0, w, h);
    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        const d = Math.hypot(x - pointer.x, y - pointer.y);
        let k = follow && d < 150 ? 1 - d / 150 : 0;
        let wave = 0;
        for (const rp of ripples) {
          const t = (now - rp.t0) / 1000;
          const front = t * SPEED;
          const dist = Math.hypot(x - rp.x, y - rp.y);
          const band = 1 - Math.abs(dist - front) / 70;
          if (band > 0) wave = Math.max(wave, band * (1 - t / LIFE));
        }
        k = Math.max(k, wave);
        ctx!.fillStyle = wave > 0.35 ? red : k > 0.25 ? hot : base;
        ctx!.globalAlpha = k ? 0.5 + k * 0.5 : 1;
        ctx!.beginPath();
        ctx!.arc(x, y, 1 + k * (wave ? 2.6 : 1.6), 0, Math.PI * 2);
        ctx!.fill();
      }
    }
    ctx!.globalAlpha = 1;
  }

  const busy = () => ripples.length > 0 || Math.abs(pointer.tx - pointer.x) + Math.abs(pointer.ty - pointer.y) > 0.5;
  const loop = (now: number) => {
    draw(now);
    raf = visible && busy() ? requestAnimationFrame(loop) : 0;
  };
  const kick = () => { if (!raf && visible) raf = requestAnimationFrame(loop); };

  readColors();
  resize();
  addEventListener('resize', resize, { passive: true });
  new MutationObserver(() => { readColors(); draw(performance.now()); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  if (tier < 2) return;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  rippleAt = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    ripples.push({ x: cx - r.left, y: cy - r.top, t0: performance.now() });
    kick();
  };
  if (!follow) return;
  host.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.tx = e.clientX - r.left;
    pointer.ty = e.clientY - r.top;
    if (pointer.x < -500) { pointer.x = pointer.tx; pointer.y = pointer.ty; }
    kick();
  }, { passive: true });
  host.addEventListener('pointerleave', () => { pointer.tx = pointer.ty = pointer.x = pointer.y = -999; kick(); });
}
