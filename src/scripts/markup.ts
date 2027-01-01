/** Local ink in SVG coordinates. The page owns tool visibility and touch-action. */
export function mountMarkup(svg: SVGSVGElement, stop: () => void) {
  const layer = svg.querySelector<SVGGElement>('#mark-layer')!;
  const toggle = document.querySelector<HTMLButtonElement>('#mark-toggle')!;
  const undo = document.querySelector<HTMLButtonElement>('#mark-undo')!;
  const maxStrokes = 48,
    maxPoints = 1536;
  let active: number | null = null;
  let path: SVGPathElement;
  let d = '',
    count = 0,
    lastX = 0,
    lastY = 0;

  function lift() {
    const id = active;
    active = null;
    if (id !== null && svg.hasPointerCapture(id)) svg.releasePointerCapture(id);
  }

  function setPen(on: boolean) {
    lift();
    if (on) stop();
    svg.classList.toggle('marking', on);
    toggle.setAttribute('aria-pressed', String(on));
  }

  function trace(event: PointerEvent) {
    if (event.pointerId !== active || count >= maxPoints) return;
    const matrix = layer.getScreenCTM();
    if (!matrix) return;
    const inverse = matrix.inverse();
    const box = svg.viewBox.baseVal;
    const samples = event.getCoalescedEvents?.();
    for (const e of samples?.length ? samples : [event]) {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse);
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
      const x = Math.max(box.x, Math.min(box.x + box.width, p.x));
      const y = Math.max(box.y, Math.min(box.y + box.height, p.y));
      if (count && Math.hypot(x - lastX, y - lastY) < 0.7) continue;
      const point = x.toFixed(1) + ' ' + y.toFixed(1);
      // A round, zero-length first segment also leaves a dot for a single tap.
      d += count ? 'L' + point : 'M' + point + 'l0 0';
      lastX = x;
      lastY = y;
      if (++count >= maxPoints) break;
    }
    path.setAttribute('d', d);
  }

  svg.addEventListener('pointerdown', (e) => {
    if (!svg.classList.contains('marking') || !e.isPrimary || e.button !== 0 || active !== null) return;
    e.preventDefault();
    svg.setPointerCapture(e.pointerId);
    active = e.pointerId;
    count = 0;
    d = '';
    path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2.6');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    path.setAttribute('pointer-events', 'none');
    if (layer.childElementCount >= maxStrokes) layer.firstElementChild!.remove();
    layer.append(path);
    undo.disabled = false;
    trace(e);
  });
  svg.addEventListener('pointermove', trace);
  svg.addEventListener('pointerup', (e) => {
    if (e.pointerId === active) {
      trace(e);
      lift();
    }
  });
  svg.addEventListener('pointercancel', (e) => {
    if (e.pointerId === active) lift();
  });
  svg.addEventListener('lostpointercapture', (e) => {
    if (e.pointerId === active) lift();
  });
  window.addEventListener('blur', lift);
  toggle.addEventListener('click', () => setPen(!svg.classList.contains('marking')));
  undo.addEventListener('click', () => {
    lift();
    layer.lastElementChild?.remove();
    undo.disabled = !layer.childElementCount;
  });

  function reset() {
    setPen(false);
    layer.replaceChildren();
    undo.disabled = true;
  }
  reset();
  return { reset };
}
