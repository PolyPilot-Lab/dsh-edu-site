import { arc, areaPath, fmt, midpoint, X, Y } from '../lib/lesson';
import { mountMarkup } from './markup';

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (t: number) => 1 - (1 - clamp(t)) ** 3;
const byId = <T extends Element = HTMLElement>(id: string) => document.querySelector<T>('#' + id)!;

export type BoardStep = 'intro' | 'start' | 'moving' | 'double' | 'bars';

export function mountWhiteboard(onStep: (step: BoardStep) => void) {
  const lesson = byId('lesson');
  const board = byId('board');
  const theater = byId<HTMLDialogElement>('theater');
  const expand = byId<HTMLButtonElement>('expand');
  const plot = byId<SVGSVGElement>('plot');
  const play = byId<HTMLButtonElement>('play');
  const follow = byId<HTMLButtonElement>('follow');
  const range = byId<HTMLInputElement>('limit');
  const parameter = byId('parameter');
  const readout = byId('readout');
  const proof = byId('proof');
  const pulse = byId<SVGCircleElement>('pulse');
  const gain = byId<SVGPathElement>('gain');
  const stripes = byId<SVGPathElement>('stripes');
  const trace = byId<SVGPathElement>('trace');
  const guide = byId<SVGPathElement>('height');
  const equation = byId<SVGTextElement>('equation');
  const laser = byId<SVGPathElement>('laser');
  const caption = byId('answer');
  const title = byId<SVGTitleElement>('plot-title');
  const pointer = byId<SVGGElement>('pointer');
  const bars = byId<SVGGElement>('bars');
  const loop = byId<SVGPathElement>('loop');
  const pen = byId<SVGGElement>('pen');
  const underline = byId<SVGPathElement>('underline');
  const strokes = [...plot.querySelectorAll<SVGPathElement>('#written path')].map((path) => ({
    path,
    length: path.getTotalLength(),
    // Every glyph has a local translation and scale relative to the plot.
    transform: (path.parentNode as SVGGElement).transform.baseVal.consolidate()!.matrix,
  }));
  let upper = 2;
  let count = 8;
  let lab = false;
  let frame = 0;
  let elapsed = 0;
  let paused = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = () => (lab ? 2250 : 3680);
  const markup = mountMarkup(plot, finish);
  let preview = 0;
  let timer = 0;
  let visible = false;
  const idle = new AbortController();

  function playback(label: '暂停' | '继续' | '重播') {
    play.querySelector('span')!.textContent = label;
    play.querySelector('path')!.setAttribute(
      'd',
      {
        暂停: 'M7 3v14M13 3v14',
        继续: 'M5 3l11 7-11 7Z',
        重播: 'M4 7a7 7 0 1 1 .4 7M4 2v5h5',
      }[label],
    );
  }

  function shade(b: number) {
    const area = areaPath(1, b);
    gain.setAttribute('d', area);
    stripes.setAttribute('d', area);
    trace.setAttribute('d', arc(0, b));
    pointer.setAttribute('transform', `translate(${X(b)} ${Y(b)})`);
    guide.setAttribute('d', `M0 0V${251 - Y(b)}`);
  }

  // The draggable point, shaded area, expression and slider always share one bound.
  function setUpper(b: number, sweeping = false) {
    upper = b;
    const exact = fmt(b ** 3);
    const value = fmt(b, 1);
    range.value = readout.textContent = value;
    range.style.setProperty('--progress', (b - 1) * 100 + '%');
    if (sweeping) {
      range.setAttribute('aria-valuetext', `上限 ${value}`);
      return;
    }
    onStep(b === 1 ? 'start' : b < 2 ? 'moving' : 'double');
    shade(b);
    equation.textContent = `${value}³ = ${exact}`;
    // The result can grow from a single digit to a three-place decimal.
    const scale = Math.max(1, (value.length + exact.length + 3) / 7);
    underline.setAttribute('transform', `translate(86 0) scale(${scale} 1) translate(-86 0)`);
    range.setAttribute('aria-valuetext', `上限 ${value}，面积 ${exact}`);
    follow.textContent = b === 1 ? '试试分段估算' : `为什么是 ${exact}？`;
    title.textContent = `3x² 从 0 到 ${value} 的定积分是 ${exact}。`;
    caption.textContent =
      b === 1
        ? '课件原题的面积是 1。向右拖圆点，看看多出多少。'
        : `上限从 1 变到 ${value}，面积从 1 增至 ${exact}，多出 ${fmt(b ** 3 - 1)}。`;
  }

  function drawBars(n: number) {
    onStep('bars');
    const { bars: slices, estimate } = midpoint(upper, n);
    const fragment = document.createDocumentFragment();
    for (const [i, rect] of slices.entries()) {
      const bar = document.createElementNS(plot.namespaceURI, 'rect');
      for (const [key, value] of Object.entries(rect)) bar.setAttribute(key, String(value));
      if (i === Math.floor(n / 2)) bar.setAttribute('class', 'selected');
      fragment.append(bar);
    }
    bars.replaceChildren(fragment);
    return fmt(estimate, 4);
  }

  function divide(n: number) {
    count = n;
    const measured = drawBars(n);
    const exact = fmt(upper ** 3);
    range.value = String(n);
    range.style.setProperty('--progress', ((n - 1) / 31) * 100 + '%');
    range.setAttribute('aria-valuetext', `${n} 段，中点估计 ${measured}`);
    readout.textContent = n + ' 段';
    caption.textContent = `每段取中点的高度。矩形面积之和约 ${measured}，精确值 ${exact}。`;
    title.textContent = `从 0 到 ${upper}，用 ${n} 个中点矩形估计的面积为 ${measured}，精确面积为 ${exact}。`;
  }

  // Idle subdivisions are an overlay. Leave the worked solution, bound and
  // slider in place, and schedule only the five actual changes to the drawing.
  function clearPreview() {
    clearTimeout(timer);
    if (!preview) return;
    preview = 0;
    bars.replaceChildren();
    setUpper(upper);
    playback('重播');
  }
  function previewStep() {
    if (preview === 32) {
      clearPreview();
      waitForIdle();
      return;
    }
    preview = preview ? preview * 2 : 2;
    const measured = drawBars(preview);
    caption.textContent = `分成 ${preview} 段，取中点作矩形。面积之和约 ${measured}，精确值 ${fmt(upper ** 3)}。`;
    holdPreview();
  }
  function holdPreview() {
    playback('暂停');
    timer = window.setTimeout(previewStep, preview === 32 ? 3000 : 1500);
  }
  function waitForIdle() {
    if (idle.signal.aborted || frame || paused || preview) return;
    clearTimeout(timer);
    if (visible && !document.hidden) timer = window.setTimeout(previewStep, 8000);
  }
  function checkVisibility() {
    if (idle.signal.aborted) return;
    if (!visible || document.hidden) clearPreview();
    else waitForIdle();
  }

  // Reveal individual strokes, never a horizontal mask over a whole line.
  function write(progress: number) {
    const position = progress * strokes.length;
    strokes.forEach(({ path, length, transform }, i) => {
      const t = clamp(position - i);
      path.style.strokeDashoffset = String(1 - t);
      if (position >= i && position < i + 1) {
        const p = path.getPointAtLength(t * length).matrixTransform(transform);
        pen.setAttribute('transform', `translate(${p.x} ${p.y})`);
      }
    });
  }

  // Only mutate active layers. Include the last frame of each interval even
  // when the browser skipped past it (a busy main thread or a suspended tab).
  function render(t: number, previous: number) {
    if (lab) {
      const n = Math.round(2 * 2 ** (4 * clamp(t / 2100)));
      if (count !== n) divide(n);
      return;
    }
    // The opening sweep follows the exact parabola. Tick once per tenth, as
    // on the range control, and interpolate the laser tip between ticks.
    if (t < 920) {
      const sweep = 1 + ease(t / 920);
      const rounded = Math.round(sweep * 10) / 10;
      if (upper !== rounded) setUpper(rounded, true);
      shade(sweep);
      laser.setAttribute('d', arc(Math.max(1, sweep - 0.18), sweep));
    } else if (previous < 920) {
      setUpper(2, true);
      shade(2);
      laser.setAttribute('d', '');
    }
    if (t >= 680 && previous < 1300) {
      const wave = clamp((t - 680) / 620);
      pulse.setAttribute('r', String(10 + 34 * ease(wave)));
      pulse.setAttribute('opacity', wave === 1 ? '0' : String(Math.sin(wave * Math.PI) * 0.65));
    }
    if (t >= 720 && previous < 1250) loop.style.strokeDashoffset = String(1 - clamp((t - 720) / 530));
    if (t >= 1240 && previous < 1240) pen.setAttribute('visibility', 'visible');
    if (t >= 1240 && previous < 3300) write(clamp((t - 1240) / 2060));
    if (t >= 3300 && previous < 3300) pen.setAttribute('transform', 'translate(384 67)');
    if (t >= 3460 && previous < 3460) pen.setAttribute('visibility', 'hidden');
    if (t >= 3100 && previous < 3100) {
      delete lesson.dataset.intro;
      setUpper(upper);
    }
    if (t >= 3100) equation.style.opacity = String(ease((t - 3100) / 350));
    if (t >= 3360) underline.style.strokeDashoffset = String(1 - ease((t - 3360) / 320));
  }

  // A pointer gesture, navigation or a reduced-motion preference takes over
  // immediately. Finishing never advances the student's chosen b or n.
  function finish() {
    idle.abort();
    settle();
  }
  function settle() {
    clearPreview();
    cancelAnimationFrame(frame);
    frame = 0;
    paused = false;
    if (lesson.dataset.intro) {
      delete lesson.dataset.intro;
      setUpper(upper);
    }
    write(1);
    pulse.setAttribute('opacity', '0');
    laser.setAttribute('d', '');
    pen.setAttribute('visibility', 'hidden');
    equation.style.opacity = '1';
    loop.style.strokeDashoffset = underline.style.strokeDashoffset = '0';
    playback('重播');
  }
  function pause() {
    if (!frame && !preview) return;
    clearTimeout(timer);
    shade(upper);
    cancelAnimationFrame(frame);
    frame = 0;
    paused = true;
    playback('继续');
  }
  function run() {
    if (paused && preview) {
      paused = false;
      holdPreview();
      return;
    }
    if (!paused) {
      settle();
      markup.reset();
      elapsed = 0;
      if (lab) divide(2);
      else {
        lesson.dataset.intro = 'playing';
        onStep('intro');
        follow.textContent = '看分段估算';
        title.textContent = '上限从 1 变到 2，观察曲线 3x² 下的面积。';
        setUpper(1, true);
        write(0);
        loop.style.strokeDashoffset = underline.style.strokeDashoffset = '1';
        equation.style.opacity = '0';
      }
    }
    paused = false;
    playback('暂停');
    const start = performance.now() - elapsed;
    function tick(now: number) {
      const previous = elapsed;
      elapsed = Math.max(previous, now - start);
      render(elapsed, previous);
      if (elapsed >= duration()) {
        settle();
        waitForIdle();
      } else frame = requestAnimationFrame(tick);
    }
    tick(performance.now());
  }

  play.addEventListener('click', () => {
    idle.abort();
    if (frame || (preview && !paused)) pause();
    else run();
  });
  document.addEventListener('visibilitychange', () => {
    checkVisibility();
    if (document.hidden) pause();
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) finish();
  });
  // Both the graph and the native slider allow vertical scrolling. Only a
  // completed tap or a deliberate horizontal drag should take over playback.
  function adjusts(start: PointerEvent, event: PointerEvent) {
    const dx = Math.abs(event.clientX - start.clientX);
    const dy = Math.abs(event.clientY - start.clientY);
    return (
      (event.type === 'pointermove' && dx >= 6 && dx > dy) ||
      (event.type === 'pointerup' && (dy < 6 || dx > dy))
    );
  }

  function applyRange(value: number) {
    finish();
    markup.reset();
    if (lab) divide(value);
    else setUpper(value);
  }

  // Some browsers send input on touch-down, before deciding to scroll.
  // Hold that proposed value until the gesture is known. Keep using native
  // slider geometry, keyboard steps and screen-reader adjustments.
  let pending: { start: PointerEvent; proposed?: number; cancelled?: boolean } | null = null;
  range.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') {
      if (event.isPrimary) pending = { start: event };
    } else finish();
  });
  range.addEventListener('input', () => {
    if (pending) {
      pending.proposed = range.valueAsNumber;
      range.valueAsNumber = lab ? count : upper;
    } else applyRange(range.valueAsNumber);
  });
  function resolveTouch(event: PointerEvent) {
    if (!pending || pending.start.pointerId !== event.pointerId) return;
    const accept = !pending.cancelled && adjusts(pending.start, event);
    if (!accept && event.type === 'pointermove') return;
    const proposed = pending.proposed;
    pending = null;
    if (accept && proposed !== undefined) applyRange(proposed);
  }
  range.addEventListener('pointermove', resolveTouch);
  range.addEventListener('pointerup', resolveTouch);
  range.addEventListener('pointercancel', resolveTouch);
  range.addEventListener('lostpointercapture', resolveTouch);

  follow.addEventListener('click', () => {
    finish();
    markup.reset();
    lab = !lab;
    follow.setAttribute('aria-pressed', String(lab));
    lesson.classList.toggle('lab', lab);
    proof.hidden = !lab;
    proof.textContent =
      upper === 1
        ? '先算原题。把 1 代入原函数 x³，再减去 0³，得到 1。'
        : `和原题比，宽变为 ${upper} 倍，高变为 ${fmt(upper ** 2)} 倍，面积就是 ${fmt(upper ** 3)} 倍。`;
    parameter.textContent = lab ? '分割矩形' : '拖动上限 b';
    range.max = lab ? '32' : '2';
    range.step = lab ? '1' : '0.1';
    if (!lab) {
      bars.replaceChildren();
      setUpper(upper);
      return;
    }
    follow.textContent = '← 回到上限';
    if (reduced.matches) divide(8);
    else run();
  });

  let drag: { start: PointerEvent; pending: boolean } | null = null;
  document.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || event.isPrimary) return;
    // A second finger belongs to a pinch, even when it lands outside the graph.
    if (drag?.start.pointerType === 'touch') drag = null;
    if (pending) pending.cancelled = true;
  });
  function slide(event: PointerEvent) {
    const transform = plot.getScreenCTM();
    if (!transform) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
    setUpper(Math.max(1, Math.min(2, Math.round((point.x - X(0)) / 22) / 10)));
  }
  plot.addEventListener('pointerdown', (event) => {
    if (lab || plot.classList.contains('marking') || !event.isPrimary || event.button !== 0) return;
    const matrix = plot.getScreenCTM();
    if (!matrix || new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()).x < X(1) - 22)
      return;
    drag = { start: event, pending: true };
    plot.setPointerCapture(event.pointerId);
    if (event.pointerType !== 'touch') takeOver(event);
  });

  function takeOver(event: PointerEvent) {
    if (!drag || drag.start.pointerId !== event.pointerId || lab || plot.classList.contains('marking'))
      return;
    if (drag.pending) {
      if (event.pointerType === 'touch' && !adjusts(drag.start, event)) return;
      drag.pending = false;
      finish();
      markup.reset();
    }
    slide(event);
  }
  plot.addEventListener('pointermove', takeOver);
  plot.addEventListener('pointerup', takeOver);
  plot.addEventListener('lostpointercapture', (event) => {
    if (drag?.start.pointerId === event.pointerId) drag = null;
  });

  // Move the same live SVG into the dialog. Values and playback survive resizing.
  function restore() {
    if (lesson.parentElement === board) return;
    markup.reset();
    board.append(lesson);
    board.style.height = '';
    expand.setAttribute('aria-label', '展开白板，可手写批注');
    expand.title = '展开白板';
    expand.focus({ preventScroll: true });
  }
  function collapse() {
    if (theater.open) theater.close();
    restore();
  }
  theater.addEventListener('cancel', (event) => {
    event.preventDefault();
    collapse();
  });
  expand.addEventListener('click', () => {
    idle.abort();
    if (preview) settle();
    if (theater.open) return collapse();
    board.style.height = board.getBoundingClientRect().height + 'px';
    theater.querySelector('.exercise')!.append(lesson);
    expand.setAttribute('aria-label', '收起白板');
    expand.title = '收起白板';
    theater.showModal();
    expand.focus();
  });
  // Opening a modal is a manual takeover. Keep this step until the user resumes.
  function suspend() {
    idle.abort();
    pause();
  }
  byId('source-question').addEventListener('click', () => {
    suspend();
    byId<HTMLDialogElement>('original').showModal();
  });

  theater.addEventListener('close', () => {
    if (!theater.open) restore();
  });
  lesson.querySelector<HTMLElement>('.transport')!.hidden = false;
  lesson.querySelector<HTMLElement>('.lesson-controls')!.hidden = false;
  const autoplay =
    lesson.dataset.intro === 'pending' &&
    Number(document.documentElement.dataset.motionTier) >= 2 &&
    !reduced.matches &&
    !document.hidden;
  delete lesson.dataset.intro;
  if (autoplay && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.5;
        checkVisibility();
      },
      { threshold: 0.5 },
    );
    observer.observe(plot);
    idle.signal.addEventListener('abort', () => {
      observer.disconnect();
      clearTimeout(timer);
    });
    for (const type of ['pointerdown', 'keydown', 'scroll']) {
      document.addEventListener(type, waitForIdle, { passive: true, signal: idle.signal });
    }
  } else idle.abort();
  if (autoplay) run();
  else setUpper(2);
  return {
    suspend,
    leave: () => {
      finish();
      collapse();
    },
  };
}
