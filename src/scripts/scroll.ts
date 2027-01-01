import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin);

const root = document.documentElement;
const tier = () => Number(root.dataset.motionTier ?? '3');

function showAllStatic() {
  document.querySelectorAll('.v-term, .v-ring, .v-wave, #scratchRing').forEach((n) => n.classList.add('shown'));
  document.querySelectorAll<HTMLElement>('#voiceWords .w').forEach((w) => w.classList.add('on'));
  document.querySelectorAll<HTMLElement>('.stack-chip').forEach((c) => c.classList.add('show'));
}

async function smoothScroll() {
  const { default: Lenis } = await import('lenis');
  const lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) =>
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href')!;
      const target = id === '#top' ? 0 : (document.querySelector(id) as HTMLElement | null);
      if (target === null) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -64, duration: 1.2 });
    }),
  );
}

function reveals() {
  const items = gsap.utils.toArray<HTMLElement>('.reveal');
  gsap.set(items, { y: 34, opacity: 0 });
  ScrollTrigger.batch(items, {
    start: 'top 88%',
    once: true,
    onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.08, overwrite: true }),
  });
}

function branch() {
  const mm = gsap.matchMedia();
  const main = '#branchMain';
  const side = '#branchSide';
  mm.add('(min-width: 861px)', () => {
    const tl = gsap.timeline({
      scrollTrigger: { trigger: '#branchStage', start: 'center center', end: '+=110%', pin: true, scrub: 0.6, anticipatePin: 1 },
    });
    tl.fromTo(main, { xPercent: 52, scale: 1.04 }, { xPercent: 0, scale: 1, duration: 0.5, ease: 'power2.inOut' }, 0)
      .fromTo('#branchRing', { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.25 }, 0.05)
      .fromTo('#askedStep .q', { opacity: 0, y: 8, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.15 }, 0.25)
      .fromTo('#branchArrow', { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.25, ease: 'none' }, 0.45)
      .fromTo('#branchHead', { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.68)
      .fromTo(side, { opacity: 0, x: 60, rotate: 1.5, scale: 0.94 }, { opacity: 1, x: 0, rotate: 0, scale: 1, duration: 0.4, ease: 'power3.out' }, 0.62)
      .fromTo(`${side} .step`, { opacity: 0, x: 16 }, { opacity: 1, x: 0, stagger: 0.08, duration: 0.2 }, 0.78);
  });
  mm.add('(max-width: 860px)', () => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: '#branchStage', start: 'top 70%', toggleActions: 'play none none none' } });
    tl.fromTo('#branchRing', { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.5 })
      .fromTo('#askedStep .q', { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.3 }, 0.3)
      .fromTo('#branchArrow', { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.5 }, 0.5)
      .fromTo(side, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out' }, 0.8);
  });
}

function voice() {
  const words = [...document.querySelectorAll<HTMLElement>('#voiceWords .w')];
  const marks = [...document.querySelectorAll<Element>('#voiceStage [data-at]')];
  const chips = [...document.querySelectorAll<HTMLElement>('.stack-chip')];
  const bars = [...document.querySelectorAll<HTMLElement>('#voiceWave i')];
  const heights = bars.map((_, i) => 20 + Math.abs(Math.sin(i * 1.7) * 60 + Math.sin(i * 0.6) * 20));
  let lastK = -2;
  const paint = (p: number) => {
    const k = Math.floor(p * (words.length + 1)) - 1;
    const hot = Math.floor(p * bars.length);
    bars.forEach((b, i) => {
      const on = Math.abs(i - hot) < 4 && p < 1;
      b.style.height = on ? `${heights[i]}%` : '20%';
      b.classList.toggle('hot', i < hot);
    });
    if (k === lastK) return;
    lastK = k;
    words.forEach((w, i) => { w.classList.toggle('on', i <= k); w.classList.toggle('now', i === k); });
    marks.forEach((m) => m.classList.toggle('shown', Number(m.getAttribute('data-at')) <= k));
    chips.forEach((c) => c.classList.toggle('show', Number(c.dataset.show) <= k));
  };
  const mm = gsap.matchMedia();
  mm.add('(min-width: 861px)', () => {
    ScrollTrigger.create({ trigger: '#voiceStage', start: 'center center', end: '+=90%', pin: true, scrub: true, onUpdate: (s) => paint(s.progress) });
  });
  mm.add('(max-width: 860px)', () => {
    ScrollTrigger.create({ trigger: '#voiceStage', start: 'top 75%', end: 'bottom 35%', scrub: true, onUpdate: (s) => paint(s.progress) });
  });
  paint(0);
}

function shelf() {
  gsap.from('#shelf .spine', {
    yPercent: 30, opacity: 0, rotate: (i) => (i % 2 ? 4 : -4), transformOrigin: '50% 100%',
    duration: 0.9, ease: 'back.out(1.6)', stagger: 0.06,
    scrollTrigger: { trigger: '#shelf', start: 'top 80%' },
  });
}

function scratch() {
  const box = document.getElementById('compare')!;
  const ring = document.getElementById('scratchRing')!;
  ScrollTrigger.create({
    trigger: box,
    start: 'top 75%',
    end: 'bottom 40%',
    scrub: true,
    onUpdate: (s) => {
      if (box.dataset.user) return;
      box.style.setProperty('--split', `${4 + s.progress * 92}%`);
      ring.classList.toggle('shown', s.progress > 0.55);
    },
  });
}

function closing() {
  gsap.from('.closing .emblem', {
    scale: 0.6, rotate: -12, opacity: 0, duration: 1.2, ease: 'elastic.out(1, 0.6)',
    scrollTrigger: { trigger: '.closing', start: 'top 70%' },
  });
}

export function mountScroll() {
  if (tier() <= 1) {
    showAllStatic();
    return;
  }
  if (tier() === 3 && matchMedia('(pointer: fine)').matches) void smoothScroll();
  root.classList.add('motion');
  reveals();
  branch();
  voice();
  shelf();
  scratch();
  closing();
  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}
