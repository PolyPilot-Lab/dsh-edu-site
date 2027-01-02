import { evaluate, type Attempt } from '../lib/practice';
import { at, construction, curve, snapX, tangents } from '../lib/tangent';

export function mountTangentTrial() {
  const root = document.querySelector<HTMLElement>('#trial')!;
  const get = <T extends Element = HTMLElement>(key: string) => root.querySelector<T>('#trial-' + key)!;
  const slider = get<HTMLInputElement>('x');
  const plot = get<SVGSVGElement>('plot');
  const check = get<HTMLButtonElement>('check');
  const hint = get<HTMLButtonElement>('hint');
  const feedback = get('feedback');
  let index = 0;
  let attempt: Attempt = 'fresh';
  let q = tangents[0];
  const heading = get('title');
  const intro = root.querySelector<HTMLElement>('.deck')!;
  const initial = { heading: heading.textContent, intro: intro.textContent };

  function draw() {
    const x = slider.valueAsNumber;
    const { cx, cy, line, target } = construction(q, x);
    get('point').setAttribute('transform', `translate(${cx} ${cy})`);
    get('target').setAttribute('d', target);
    get('line').setAttribute('d', line);
    get('drop').setAttribute('d', `M${cx} ${cy} V236`);
    get('coord').textContent = `x = ${x}`;
    get('chart-title').textContent = `y = ${q.formula}，切点横坐标 ${x}`;
    feedback.textContent = attempt === 'hinted'
      ? `令导数 ${q.derivative} = ${q.slope}，算一算 x。`
      : `这一次，目标斜率是 ${q.slope}。`;
  }

  // A tap adjusts the graph. A vertical swipe or a pinch should only move the page.
  let drag: { pointerId: number; clientX: number; clientY: number; range: boolean } | null = null;
  let pending: number | undefined;
  let initialX = q.start;
  function start(event: PointerEvent) {
    if (!event.isPrimary) {
      drag = null;
      return;
    }
    if (event.button !== 0 || slider.disabled) return;
    initialX = slider.valueAsNumber;
    pending = undefined;
    drag = {
      pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY,
      range: event.currentTarget === slider && event.pointerType === 'touch',
    };
    if (event.currentTarget === plot) {
      plot.setPointerCapture(event.pointerId);
      if (event.pointerType !== 'touch') move(event);
    }
  }
  function move(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointerId || slider.disabled) return;
    const dx = Math.abs(event.clientX - drag.clientX);
    const dy = Math.abs(event.clientY - drag.clientY);
    if (event.pointerType === 'touch' && (dx < 6 || dx <= dy) &&
        !(event.type === 'pointerup' && dy < 6)) return;
    if (event.currentTarget === plot) {
      const matrix = plot.getScreenCTM();
      if (!matrix) return;
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      slider.valueAsNumber = snapX(point.x);
    } else {
      // A range input may fire on touch-down, before the browser decides to scroll.
      drag = null;
      if (pending === undefined) return;
      slider.valueAsNumber = pending;
    }
    draw();
  }
  function stop(event: PointerEvent) {
    if (drag?.pointerId === event.pointerId) drag = null;
  }
  for (const [type, listener] of [
    ['pointerdown', start], ['pointermove', move], ['pointerup', move],
    ['pointerup', stop], ['pointercancel', stop], ['lostpointercapture', stop],
  ] as const) {
    plot.addEventListener(type, listener);
    slider.addEventListener(type, listener);
  }
  slider.addEventListener('input', () => {
    if (drag?.range) {
      pending = slider.valueAsNumber;
      slider.valueAsNumber = initialX;
    } else draw();
  });

  hint.addEventListener('click', () => {
    attempt = evaluate(attempt, 'hint');
    get('state').textContent = '已看提示';
    draw();
  });

  check.addEventListener('click', () => {
    if (attempt === 'independent' || attempt === 'assisted') {
      index = (index + 1) % tangents.length;
      q = tangents[index];
      attempt = 'fresh';
      heading.textContent = q.slope === 0 ? initial.heading : `哪里斜率是 ${q.slope}？`;
      intro.textContent = q.slope === 0
        ? initial.intro
        : `让切线和虚线重合。x 增加 1，y 就${q.slope > 0 ? '增加' : '减少'} ${Math.abs(q.slope)}。`;
      get('count').textContent = `第 ${index + 1} 题 / 共 ${tangents.length} 题`;
      get('state').textContent = '尚未作答';
      get('formula').textContent = `y = ${q.formula}`;
      get('curve').setAttribute('d', curve(q));
      get('area').setAttribute('d', curve(q) + 'V236H52Z');
      check.textContent = '核对切线';
      slider.disabled = hint.disabled = false;
      slider.valueAsNumber = q.start;
      draw();
      slider.focus({ preventScroll: true });
      return;
    }
    drag = null;
    const { correct, slope } = at(q, slider.valueAsNumber);
    attempt = evaluate(attempt, correct ? 'correct' : 'wrong');
    if (!correct) {
      get('state').textContent = '待独立过';
      feedback.textContent = `这里的斜率是 ${slope}。向${(q.slope - slope) * q.a > 0 ? '右' : '左'}移一点，试着调到 ${q.slope}。`;
      return;
    }
    const independent = attempt === 'independent';
    slider.disabled = hint.disabled = true;
    check.textContent = index === tangents.length - 1 ? '再练一轮' : '换一道题';
    get('state').textContent = independent ? '独立过' : '待独立过';
    feedback.textContent = `答对了！代入 x = ${slider.value}，导数 ${q.derivative} = ${slope}。` +
      (independent ? '独立过。' : '下题再独立试一次。');
  });

  draw();
  root.querySelector<HTMLElement>('.trial-controls')!.hidden = false;
}
