import { mountHomeLab } from './home-lab';
import { mountBranch, mountReference } from './home-notes';
import { mountHomeVoice, mountHomeScratch } from './home-steps';

export function mountHomeTools() {
  const byId = (id: string) => document.getElementById(id)!;
  const section = byId('tools');
  const stage = byId('demo-stage');
  const play = byId('demo-play');
  const bar = byId('demo-progress');
  const picker = section.querySelector<HTMLElement>('.demo-picker')!;
  const tabs = [...picker.querySelectorAll<HTMLAnchorElement>('[data-demo]')];
  const panels = tabs.map((tab) => byId('demo-' + tab.dataset.demo));
  const narrow = matchMedia('(max-width: 930px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const automatic = Number(document.documentElement.dataset.motionTier) >= 2;
  const examples = {
    labs: mountHomeLab(byId('demo-labs'), select),
    voice: mountHomeVoice(byId('demo-voice')),
    branch: mountBranch(byId('demo-branch')),
    scratch: mountHomeScratch(byId('demo-scratch')),
    source: mountReference(byId('demo-source')),
  };
  // A hand-adjusted value belongs to its own lesson, including each experiment.
  // Only an explicit press of Play can advance that lesson again, once.
  const held = new Set<HTMLInputElement>();
  let example = examples.labs;
  let slider: HTMLInputElement;
  let visible = false;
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
    section.dataset.playback = state;
    const playing = state === 'playing';
    const end = progress >= 1;
    const manual = held.has(slider);
    const action = end ? '重播演示' : manual && progress > 0 ? '继续演示' : '播放演示';
    play.querySelector('span')!.textContent = playing ? '暂停演示' : action;
    play.querySelector('path')!.setAttribute('d', playing ? 'M7 3v14M13 3v14' : 'M5 3l11 7-11 7Z');
    const status = byId('demo-state');
    if (playing) status.textContent = '拖动即可暂停';
    else if (state === 'waiting') status.textContent = end ? '稍后自动重播' : '静置后自动播放，拖动即停';
    else if (manual) status.textContent = end ? '演示结束' : '已暂停，保留当前进度';
    else status.textContent = '拖动试试，或点播放演示';
  }
  function stop() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    timer = frame = 0;
  }
  function sync() {
    progress = example.sync();
    bar.style.transform = 'scaleX(' + progress + ')';
  }
  function available() {
    return visible && !document.hidden && !document.querySelector('dialog[open]');
  }
  function schedule() {
    if (pending) pending.resume = false;
    stop();
    sync();
    if (!available()) return display('offscreen');
    if (held.has(slider) || !automatic || reduced.matches || pending) return display('paused');
    display('waiting');
    waitForIdle();
  }
  function waitForIdle() {
    clearTimeout(timer);
    timer = window.setTimeout(start, progress >= 1 ? 5500 : 2800);
  }
  function start() {
    stop();
    if (document.hidden || pending || document.querySelector('dialog[open]')) return schedule();
    if (progress >= 1) progress = 0;
    display('playing');
    let last = performance.now();
    function tick(now: number) {
      progress = Math.min(1, progress + Math.max(0, Math.min(100, now - last)) / example.duration());
      last = now;
      example.frame(progress);
      bar.style.transform = 'scaleX(' + progress + ')';
      if (progress >= 1) schedule();
      else frame = requestAnimationFrame(tick);
    }
    tick(last);
  }
  function hold() {
    held.add(slider);
    stop();
    sync();
    display('paused');
  }
  play.addEventListener('click', () => {
    held.add(slider);
    if (frame) return hold();
    if (!visible) stage.scrollIntoView({ block: 'center' });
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
  stage.addEventListener('focusin', (event) => {
    if (!pending && event.target === slider && slider.matches(':focus-visible')) hold();
  });
  stage.querySelector('summary')!.addEventListener('click', hold);

  // Normal scrolling through the section should not count as idle time.
  document.addEventListener(
    'scroll',
    () => {
      if (timer) waitForIdle();
    },
    { passive: true },
  );

  function select() {
    pending = null;
    slider = [...stage.querySelectorAll('input')].find((input) => !input.closest('[hidden]'))!;
    schedule();
  }
  function choose(index: number) {
    if (location.hash.startsWith('#demo-') && location.hash !== '#' + panels[index].id) {
      history.replaceState(null, '', '#' + panels[index].id);
    }
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.classList.toggle('chosen', i === index);
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    byId('demo-number').textContent = '0' + (index + 1);
    byId('demo-name').textContent = tabs[index].querySelector('strong')!.textContent;
    example = examples[tabs[index].dataset.demo as keyof typeof examples];
    select();
  }
  const orientation = () =>
    picker.setAttribute('aria-orientation', narrow.matches ? 'horizontal' : 'vertical');
  picker.setAttribute('role', 'tablist');
  orientation();
  narrow.addEventListener('change', orientation);
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', (event) => {
      if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      choose(i);
    });
    tab.addEventListener('keydown', (event) => {
      if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
      const keys: Record<string, number> = {
        Home: 0,
        End: tabs.length - 1,
        ' ': i,
        [narrow.matches ? 'ArrowLeft' : 'ArrowUp']: i - 1,
        [narrow.matches ? 'ArrowRight' : 'ArrowDown']: i + 1,
      };
      if (keys[event.key] === undefined) return;
      event.preventDefault();
      const next = (keys[event.key] + tabs.length) % tabs.length;
      choose(next);
      tabs[next].focus();
    });
  });

  function openLink() {
    const index = panels.findIndex((panel) => '#' + panel.id === location.hash);
    if (index < 0) return;
    choose(index);
    stage.scrollIntoView({ block: 'center' });
  }
  const source = document.querySelector<HTMLAnchorElement>('[data-demo-source]');
  if (source) {
    source.href = '#demo-source';
    source.addEventListener('click', (event) => {
      if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      if (source.hash !== location.hash) history.pushState(null, '', source.hash);
      openLink();
      picker.querySelector<HTMLElement>('[aria-selected=true]')!.focus({ preventScroll: true });
    });
  }
  window.addEventListener('hashchange', openLink);
  if (panels.some((panel) => '#' + panel.id === location.hash)) openLink();
  else choose(0);
  section.dataset.ready = '';
  if ('IntersectionObserver' in window)
    new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.42;
        if (!visible || !frame) schedule();
      },
      { threshold: 0.42, rootMargin: '-54px 0px 0px' },
    ).observe(stage);
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', schedule);
  reduced.addEventListener('change', schedule);
  const modal = new MutationObserver(schedule);
  document
    .querySelectorAll('dialog')
    .forEach((dialog) => modal.observe(dialog, { attributes: true, attributeFilter: ['open'] }));
}
