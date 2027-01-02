import { evaluate, type Attempt } from '../lib/practice';
import { at, construction, curve, formula, px, snapX, type Challenge } from '../lib/tangent';

export function mountTangentTrial() {
  const root = document.querySelector<HTMLElement>('#trial')!;
  const get = <T extends Element = HTMLElement>(key: string) => root.querySelector<T>('#trial-' + key)!;
  const slider = get<HTMLInputElement>('x');
  const plot = get<SVGSVGElement>('plot');
  const check = get<HTMLButtonElement>('check');
  const hint = get<HTMLButtonElement>('hint');
  const feedback = get('feedback');
  const tangents: Challenge[] = JSON.parse(root.dataset.challenges!);
  let index = 0;
  let attempt: Attempt = 'fresh';
  let q = tangents[0];
  const heading = get('title');
  const intro = root.querySelector<HTMLElement>('.deck')!;
  const fmt = (value: number) => String(value).replace('-', '−');

  function draw() {
    const x = slider.valueAsNumber;
    const { cx, cy, line, slope, stiffness } = construction(q, x);
    get('point').setAttribute('transform', `translate(${cx} ${cy})`);
    get('slope').textContent = fmt(slope);
    get('stiffness').textContent = fmt(stiffness);
    slider.setAttribute('aria-valuetext', `x = ${x}，斜率 ${slope}，刚度 ${stiffness}`);
    get('line').setAttribute('d', line);
    get('drop').setAttribute('d', `M${cx} ${cy} V236`);
    get('coord').textContent = `x = ${x}`;
    get('chart-title').textContent = `${formula(q)}，切点横坐标 ${x}`;
    feedback.textContent = attempt === 'hinted' ? q.hint : '蓝线是切线。合力等于势能斜率的相反数。';
  }

  // A tap adjusts the graph. A vertical swipe or a pinch should only move the page.
  let drag: { pointerId: number; clientX: number; clientY: number; range: boolean } | null = null;
  let pending: number | undefined;
  let initialX: number = q.start;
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
      heading.textContent = q.title;
      intro.textContent = q.prompt;
      get('count').textContent = `${index + 1} / ${tangents.length}`;
      get('state').textContent = '尚未作答';
      get('formula').textContent = formula(q);
      const path = curve(q);
      get('curve').setAttribute('d', path);
      get('area').setAttribute('d', path + `V236H${px(-2.25)}Z`);
      check.textContent = '核对位置';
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
      feedback.textContent = slope !== 0
        ? `合力是 ${fmt(-slope)}，小球会向${slope > 0 ? '左' : '右'}加速。先找合力为零的位置。`
        : '这里的刚度大于零，仍是稳定平衡点。再找一个刚度也为零的位置。';
      return;
    }
    const independent = attempt === 'independent';
    slider.disabled = hint.disabled = true;
    check.textContent = index === tangents.length - 1 ? '再练一轮' : '换一道题';
    get('state').textContent = independent ? '独立过' : '待独立过';
    feedback.textContent = q.solution + (independent ? '独立过。' : '待独立过。');
  });

  draw();
  root.querySelector<HTMLElement>('.trial-controls')!.hidden = false;
}
