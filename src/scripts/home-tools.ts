import { mountHomeLab } from './home-lab';
import { mountBranch, mountReference } from './home-notes';
import { mountHomeVoice, mountHomeScratch } from './home-steps';
import { tutorLine } from './tutor-line';

const lessons = {
  'demo-labs': mountHomeLab,
  'demo-voice': mountHomeVoice,
  'demo-branch': mountBranch,
  'demo-scratch': mountHomeScratch,
  'demo-source': mountReference,
};

type Lesson = ReturnType<(typeof lessons)[keyof typeof lessons]>;

export function mountHomeTools() {
  const section = document.getElementById('tools')!;
  const nav = document.getElementById('nav')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const automatic = Number(document.documentElement.dataset.motionTier) >= 2;
  type Player = ReturnType<typeof mountPlayer>;
  let active: Player | undefined;

  function activate(player?: Player) {
    if (player === active) return;
    const previous = active;
    active = player;
    previous?.schedule();
    active?.schedule();
  }

  function mountPlayer(row: HTMLElement) {
    const stage = row.querySelector<HTMLElement>('.demo-stage')!;
    const buddy = row.querySelector<HTMLButtonElement>('.demo-buddy')!;
    const teacher = row.querySelector<HTMLElement>('.tutor-speech')!;
    const line = teacher.querySelector<HTMLElement>('.tutor-line')!;
    const hints = [...row.querySelectorAll<HTMLElement>('.buddy-replies > span')];
    const sliders = [...stage.querySelectorAll('input')];
    const play = row.querySelector<HTMLButtonElement>('.demo-play')!;
    const status = row.querySelector<HTMLElement>('.demo-state')!;
    const bar = row.querySelector<HTMLElement>('.demo-progress')!;
    const selected = () => sliders.find((input) => !input.closest('[hidden]'))!;
    // Each slider retains its own manual stop, even across lab switches and scrolling.
    const held = new Set<HTMLInputElement>();
    let rotateLabs = true;
    const lesson: Lesson = lessons[row.id as keyof typeof lessons](stage, () => {
      rotateLabs = false;
      pending = null;
      slider = selected();
      showHint(false);
      schedule();
    });
    let slider = selected();
    let frame = 0;
    let timer = 0;
    let progress = 0;
    let pending: {
      start: PointerEvent;
      value: string;
      resume: boolean;
      proposed?: string;
      pinch?: boolean;
    } | null = null;

    function display(state: 'paused' | 'playing' | 'waiting' | 'offscreen') {
      row.dataset.playback = state;
      row.toggleAttribute('data-finished', state !== 'offscreen' && progress >= 1);
      const playing = state === 'playing';
      const end = progress >= 1;
      const manual = held.has(slider);
      const action = end ? '重播演示' : manual && progress > 0 ? '继续演示' : '播放演示';
      play.querySelector('span')!.textContent = playing ? '暂停演示' : action;
      play.querySelector('path')!.setAttribute('d', playing ? 'M5 3h3v14H5zM12 3h3v14h-3z' : 'M5 3v14l12-7Z');
      if (playing) status.textContent = '拖动即可暂停';
      else if (state === 'waiting') {
        status.textContent = !end ? '静置后自动播放' : rotateLabs && 'advance' in lesson
          ? '接下来 · ' + lesson.nextLabel() : '稍后自动重播';
      } else status.textContent = end ? '演示结束' : manual ? '已保留当前进度' : '拖动试试';
    }
    function stop() {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      timer = frame = 0;
    }
    function updateProgress() {
      bar.style.transform = 'scaleX(' + progress + ')';
      const cue = tutorLine(slider.id, slider.valueAsNumber);
      if (cue && line.textContent !== cue) line.textContent = cue;
    }
    function available() {
      return active?.stage === stage && !document.hidden && !document.querySelector('dialog[open]');
    }
    function schedule() {
      if (pending) pending.resume = false;
      stop();
      progress = lesson.sync();
      updateProgress();
      if (!available()) return display('offscreen');
      if (held.has(slider) || !automatic || reduced.matches || pending) return display('paused');
      display('waiting');
      waitForIdle();
    }
    function waitForIdle() {
      if (row.dataset.playback !== 'waiting') return;
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!available() || pending || reduced.matches) return schedule();
        if (progress >= 1 && rotateLabs && 'advance' in lesson) {
          lesson.advance();
          slider = selected();
        }
        start();
      }, progress >= 1 ? 3500 : 1200);
    }
    function start() {
      if (!available() || pending) return schedule();
      stop();
      if (progress >= 1) progress = 0;
      display('playing');
      let last = performance.now();
      function tick(now: number) {
        progress = Math.min(1, progress + Math.max(0, Math.min(100, now - last)) / lesson.duration());
        last = now;
        lesson.frame(progress);
        updateProgress();
        if (progress >= 1) schedule();
        else frame = requestAnimationFrame(tick);
      }
      tick(last);
    }
    function hold() {
      rotateLabs = false;
      held.add(slider);
      schedule();
    }
    function showHint(open: boolean) {
      teacher.hidden = open;
      const index = open ? sliders.indexOf(slider) : -1;
      hints.forEach((hint, i) => { hint.hidden = i !== index; });
      buddy.setAttribute('aria-pressed', String(open));
    }
    buddy.disabled = false;
    buddy.addEventListener('click', () => {
      hold();
      showHint(buddy.getAttribute('aria-pressed') !== 'true');
    });
    play.addEventListener('click', () => {
      if (frame) return hold();
      showHint(false);
      if (active?.stage !== stage) {
        stage.scrollIntoView({ block: 'center' });
        activate(player);
      }
      rotateLabs = false;
      held.add(slider);
      start();
    });
    // Defer native touch-down input until a tap or horizontal gesture is confirmed.
    // Scrolling through the chart and pinch zoom must leave the experiment intact.
    stage.addEventListener('pointerdown', (event) => {
      if (event.target !== slider || !event.isPrimary) return;
      if (event.pointerType !== 'touch') return hold();
      pending = { start: event, value: slider.value, resume: !!frame };
      stop();
    });
    document.addEventListener('pointerdown', (event) => {
      if (pending && event.pointerType === 'touch' && !event.isPrimary) pending.pinch = true;
    });
    stage.addEventListener(
      'input',
      (event) => {
        if (pending && event.target === slider) {
          pending.proposed = slider.value;
          slider.value = pending.value;
          event.stopImmediatePropagation();
        }
      },
      true,
    );
    function resolve(event: PointerEvent) {
      if (!pending || pending.start.pointerId !== event.pointerId) return;
      const dx = Math.abs(event.clientX - pending.start.clientX);
      const dy = Math.abs(event.clientY - pending.start.clientY);
      const horizontal = dx >= 6 && dx > dy;
      if (event.type === 'pointermove' && (!horizontal || pending.pinch)) return;
      const accept =
        !pending.pinch &&
        (event.type === 'pointermove' || (event.type === 'pointerup' && (horizontal || dy < 6)));
      const { proposed, resume } = pending;
      pending = null;
      if (!accept) return resume && available() ? start() : schedule();
      if (proposed === undefined) return hold();
      slider.value = proposed;
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    }
    stage.addEventListener('pointermove', resolve);
    stage.addEventListener('pointerup', resolve);
    stage.addEventListener('pointercancel', resolve);
    stage.addEventListener('lostpointercapture', resolve);
    stage.addEventListener('input', (event) => {
      if (event.target === slider) hold();
    });
    // Home, End or an arrow at a limit may not emit input. Still honour the key.
    stage.addEventListener('keydown', (event) => {
      if (event.target === slider && /^(Arrow(Left|Right|Up|Down)|Home|End|PageUp|PageDown)$/.test(event.key))
        hold();
    });
    stage.addEventListener('focusin', (event) => {
      const target = event.target;
      if (pending || !(target instanceof HTMLElement) || !target.matches(':focus-visible')) return;
      if (target === slider || target.tagName === 'SUMMARY') hold();
      // Do not replace the selected experiment under a keyboard user's focus.
      if (target.matches('[role="tab"]')) rotateLabs = false;
    });
    stage.querySelector('summary')?.addEventListener('click', hold);
    const player = { row, stage, schedule, stop, waitForIdle };
    schedule();
    return player;
  }

  const players = [...section.querySelectorAll<HTMLElement>('.demo-row')].map(mountPlayer);
  section.dataset.ready = '';

  // A tall viewport can show two complete illustrations. Run just the stage
  // nearest the reading position, without moving the document or its focus.
  function pickStage() {
    const top = nav.offsetHeight;
    const center = (innerHeight + top) / 2;
    let nearest: Player | undefined;
    let distance = Infinity;
    for (const player of players) {
      const rect = player.stage.getBoundingClientRect();
      const visible = Math.min(innerHeight, rect.bottom) - Math.max(top, rect.top);
      if (visible < 0.42 * Math.min(rect.height, innerHeight - top)) continue;
      // On tall screens the next example may be closer to center even though
      // the reader has just navigated to this one via a fragment link.
      if (player.row.matches(':target')) {
        const inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
        if (Math.abs(player.row.getBoundingClientRect().top - inset) < 2) return activate(player);
      }
      const delta = Math.abs(rect.top + rect.height / 2 - center);
      if (delta < distance) {
        distance = delta;
        nearest = player;
      }
    }
    activate(nearest);
  }
  function refresh() {
    active?.schedule();
  }
  document.addEventListener('scroll', () => {
    pickStage();
    active?.waitForIdle();
  }, { passive: true });
  window.addEventListener('resize', pickStage);
  window.addEventListener('hashchange', pickStage);
  window.addEventListener('pagehide', () => active?.stop());
  window.addEventListener('pageshow', () => {
    pickStage();
    refresh();
  });
  document.addEventListener('visibilitychange', refresh);
  reduced.addEventListener('change', refresh);
  const modal = new MutationObserver(refresh);
  document.querySelectorAll('dialog').forEach((dialog) =>
    modal.observe(dialog, { attributes: true, attributeFilter: ['open'] }),
  );
  if ('ResizeObserver' in window) new ResizeObserver(pickStage).observe(section);
  pickStage();
}
