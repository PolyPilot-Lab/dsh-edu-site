import { waterAngle } from '../lib/refraction';

export function mountBranch(root: HTMLElement) {
  const slider = root.querySelector('input')!;
  const label = root.querySelector('#incidence-value')!;
  const incidence = root.querySelector('#incident-angle')!;
  const refraction = root.querySelector('#water-angle')!;
  const incoming = root.querySelector('#incident-ray')!;
  const straight = root.querySelector('#ray-extension')!;
  const bent = root.querySelector('#bent-ray')!;
  const incidentArc = root.querySelector('#incident-arc')!;
  const bentArc = root.querySelector('#bent-arc')!;
  const maximum = +slider.max;
  let last = -1;
  function update() {
    const angle = slider.valueAsNumber;
    if (last === angle) return;
    last = angle;
    const refracted = waterAngle(angle);
    incoming.setAttribute('transform', 'rotate(' + -angle + ')');
    straight.setAttribute('transform', 'rotate(' + -angle + ')');
    bent.setAttribute('transform', 'rotate(' + -refracted + ')');
    incidentArc.setAttribute('stroke-dasharray', angle + ' 100');
    bentArc.setAttribute('stroke-dasharray', refracted + ' 100');
    label.textContent = incidence.textContent = angle + '°';
    refraction.textContent = refracted.toFixed(1) + '°';
    slider.setAttribute('aria-valuetext', '入射角 ' + incidence.textContent + '，折射角 ' + refraction.textContent);
    slider.style.setProperty('--fill', angle / maximum * 100 + '%');
  }
  slider.addEventListener('input', update);
  update();
  return {
    duration: () => 11000,
    sync: () => slider.valueAsNumber / maximum,
    frame(t: number) {
      slider.valueAsNumber = t * maximum;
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
