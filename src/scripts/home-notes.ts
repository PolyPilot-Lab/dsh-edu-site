import { airAngle, criticalAngle, criticalTick, snellRatio } from '../lib/refraction';

export function mountBranch(root: HTMLElement) {
  const slider = root.querySelector('input')!;
  const label = root.querySelector('#incidence-value')!;
  const incidence = root.querySelector('#incident-angle')!;
  const refraction = root.querySelector('#water-angle')!;
  const incoming = root.querySelector('#incident-ray')!;
  const reflected = root.querySelector('#reflected-ray')!;
  const note = root.querySelector('#ray-note')!;
  const ratio = root.querySelector('#snell-value')!;
  const straight = root.querySelector('#ray-extension')!;
  const bent = root.querySelector('#bent-ray')!;
  const incidentArc = root.querySelector('#incident-arc')!;
  const bentArc = root.querySelector('#bent-arc')!;
  // Scrubbing and autoplay share the same reading interval. Remember the
  // exact position within it so that pausing at the critical angle doesn't restart the hold.
  const target = criticalTick;
  const maximum = +slider.max;
  const sweepMs = 11000;
  const holdMs = 3000;
  const duration = sweepMs + holdMs;
  const arrival = sweepMs * target / maximum;
  let progress = 0;
  let last = -1;
  function update() {
    const angle = slider.valueAsNumber;
    if (last === angle) return;
    last = angle;
    const critical = angle === target;
    const refracted = airAngle(critical ? criticalAngle : angle);
    const rotation = 'rotate(' + -angle + ')';
    incoming.setAttribute('transform', rotation);
    reflected.setAttribute('transform', rotation);
    reflected.setAttribute('opacity', angle < target ? '.45' : '1');
    incidentArc.setAttribute('stroke-dasharray', angle + ' 100');
    const display = refracted === null ? 'none' : 'inline';
    straight.setAttribute('display', display);
    straight.setAttribute('transform', rotation);
    bent.setAttribute('display', display);
    bentArc.setAttribute('display', display);
    if (refracted !== null) {
      bent.setAttribute('transform', 'rotate(' + -refracted + ')');
      bentArc.setAttribute('stroke-dasharray', refracted + ' 100');
    }
    incidence.textContent = angle + '°';
    label.textContent = (critical ? '≈' : '') + incidence.textContent;
    refraction.textContent = refracted === null ? '全反射' : refracted.toFixed(1) + '°';
    ratio.textContent = critical ? 'θc = arcsin(3/4) ≈ ' + target + '°'
      : '(4/3) sin θ₁ ≈ ' + snellRatio(angle).toFixed(3) + (refracted === null ? ' > 1' : ' < 1');
    note.textContent = refracted === null ? '无实数解，发生全反射。'
      : critical ? '折射光恰好沿界面传播。' : angle ? '折射光远离法线。' : '垂直入射，光线不偏折。';
    slider.setAttribute('aria-valuetext', '入射角 ' + incidence.textContent + '，' +
      (refracted === null ? '' : '折射角 ') + refraction.textContent);
    slider.style.setProperty('--fill', angle / maximum * 100 + '%');
  }
  function readSlider() {
    const angle = slider.valueAsNumber;
    progress = (sweepMs * angle / maximum + (angle > target ? holdMs : 0)) / duration;
    update();
  }
  slider.addEventListener('input', readSlider);
  readSlider();
  return {
    duration: () => duration,
    sync: () => progress,
    frame(t: number) {
      progress = t;
      const elapsed = t * duration;
      const held = Math.max(0, Math.min(holdMs, elapsed - arrival));
      slider.valueAsNumber = (elapsed - held) * maximum / sweepMs;
      update();
    },
  };
}

export function mountReference(root: HTMLElement) {
  const marks = [...root.querySelectorAll('mark')];
  const range = root.querySelector('input')!;
  const note = root.querySelector('#lecture-tip')!;
  const count = root.querySelector('#lecture-step')!;
  let step = -1;
  let progress = 0;
  function update() {
    const next = range.valueAsNumber - 1;
    if (next === step) return;
    step = next;
    marks.forEach((m, i) => m.classList.toggle('lit', i === step));
    count.textContent = (step + 1) + ' / ' + marks.length;
    note.textContent = marks[step].dataset.note!;
    range.setAttribute('aria-valuetext', marks[step].textContent + '，' + note.textContent);
    range.style.setProperty('--fill', (step / (marks.length - 1)) * 100 + '%');
  }
  range.addEventListener('input', () => {
    update();
    progress = step / (marks.length - 1);
  });
  update();
  return {
    duration: () => 11500,
    sync: () => progress,
    frame(t: number) {
      progress = t;
      range.valueAsNumber = Math.min(marks.length, 1 + Math.floor(t * marks.length));
      update();
    },
  };
}
