import { elimination, firstPeak, positives, wavePath, waveY } from '../lib/home-lab';

export function mountHomeLab(root: HTMLElement, onChange: () => void) {
  const one = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('.home-tabs button')];
  const panels = [...root.querySelectorAll<HTMLElement>('.home-experiment')];
  const ranges = [...root.querySelectorAll<HTMLInputElement>('.home-adjust input')];
  const readings = [...root.querySelectorAll<HTMLElement>('.home-reading')];
  const wave = root.querySelector<SVGPathElement>('#home-wave')!;
  // FilmPreview temporarily moves this panel outside the chapter's DOM.
  const trace = one('.home-trace');
  const peak = one('#home-peak');
  const ratio = one('#home-overshoot');
  const cells = [...root.querySelectorAll<HTMLElement>('.home-matrix span')];
  // The small slate beside the experiment shares the full chart's data.
  const slate = root.closest('.demo-row')!.querySelector<SVGSVGElement>('.tutor-slate')!;
  const charts = [...slate.querySelectorAll('g')];
  const chalk = slate.querySelector<SVGPathElement>('.slate-wave')!;
  const positive = slate.querySelector<SVGRectElement>('.slate-positive')!;
  const dots = slate.querySelectorAll('circle');
  let active = 0;

  function choose(index: number) {
    active = index;
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
      charts[i].toggleAttribute('hidden', i !== index);
    });
  }
  function select(index: number) {
    choose(index);
    onChange();
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', (e) => {
      const keys: Record<string, number> = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1 };
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || keys[e.key] === undefined) return;
      e.preventDefault();
      e.stopPropagation();
      const index = (keys[e.key] + tabs.length) % tabs.length;
      select(index);
      tabs[index].focus();
    });
  });

  const progress = (input: HTMLInputElement) =>
    (input.valueAsNumber - +input.min) / (+input.max - +input.min);
  const positions = ranges.map(progress);

  // Keep the marker on the exact sum even between integer changes of N.
  function moveTrace(position: number) {
    const x = 0.05 + position * 0.9;
    trace.style.left = x * 100 + '%';
    trace.style.top = waveY(x, ranges[0].valueAsNumber) / 2 + '%';
  }

  function update(i: number) {
    const input = ranges[i];
    const value = input.valueAsNumber;
    const label = value + [' 项', '%', ' / 6'][i];
    input.style.setProperty('--fill', progress(input) * 100 + '%');
    readings[i].textContent = label;
    input.setAttribute('aria-valuetext', label);
    if (i === 0) {
      const curve = wavePath(value);
      wave.setAttribute('d', curve);
      chalk.setAttribute('d', curve);
      const { fraction, y, overshoot } = firstPeak(value);
      peak.style.left = 100 * fraction + '%';
      peak.style.top = y / 2 + '%';
      ratio.textContent = '过冲 ' + overshoot.toFixed(2) + '%';
    } else if (i === 1) {
      const { trueCount, falseCount, percent } = positives(value);
      one('#home-posterior').textContent = percent.toFixed(1) + '%';
      one('#home-positive').style.width = percent + '%';
      positive.setAttribute('width', String(260 * percent / 100));
      one('#home-true').textContent = String(trueCount);
      one('#home-false').textContent = String(falseCount);
    } else {
      const step = elimination[value];
      cells.forEach((cell, j) => {
        cell.textContent = String(step.values[j]);
        const changed = Math.floor(j / 4) === step.row;
        cell.classList.toggle('home-changed', changed);
        dots[j].classList.toggle('changed', changed);
        dots[j].classList.toggle('zero', step.values[j] === 0);
      });
      one('#home-operation').textContent = step.op;
      one('#home-matrix-note').textContent = value === elimination.length - 1
        ? '秩为 2。令 z = t，则 x = 7 − 2t，y = t − 1。'
        : '左边是各传感器的响应系数，右边是读数。';
    }
  }

  ranges.forEach((input, i) => {
    input.addEventListener('input', () => {
      positions[i] = progress(input);
      update(i);
      if (i === 0) moveTrace(positions[i]);
    });
    update(i);
  });
  moveTrace(positions[0]);

  return {
    // Change the experiment without dispatching a click or moving focus.
    nextLabel: () => tabs[(active + 1) % tabs.length].textContent,
    advance: () => choose((active + 1) % tabs.length),
    frame(p: number) {
      const input = ranges[active];
      const previous = input.valueAsNumber;
      positions[active] = p;
      input.valueAsNumber = +input.min + (+input.max - +input.min) * p;
      if (input.valueAsNumber !== previous) update(active);
      if (active === 0) moveTrace(p);
    },
    duration: () => [11000, 10000, 12000][active],
    sync: () => positions[active],
  };
}
