export function mountBranch(root: HTMLElement) {
  const width = root.querySelector('input')!;
  const value = root.querySelector('#query-width')!;
  const rate = root.querySelector('#query-rate')!;
  const strip = root.querySelector('#query-strip')!;
  const rect = root.querySelector('#query-average')!;
  const end = root.querySelector('#query-point')!;
  let last = 0;
  function update() {
    const h = width.valueAsNumber;
    if (last === h) return;
    last = h;
    // Average of 3x² over [1, 1+h]. Cancel h before evaluating near zero.
    const avg = 3 + 3 * h + h * h;
    const x = 280 + 240 * h;
    const y = 210 - 44 * (1 + h) ** 2;
    strip.setAttribute('d', `M280 166Q${280 + 120 * h} ${166 - 44 * h} ${x} ${y}V210H280Z`);
    rect.setAttribute('d', `M280 ${210 - (avg * 44) / 3}H${x}V210H280Z`);
    end.setAttribute('cx', String(x));
    end.setAttribute('cy', String(y));
    rate.textContent = String(+avg.toFixed(4));
    value.textContent = h.toFixed(2);
    width.setAttribute('aria-valuetext', `宽 ${value.textContent}，平均高度 ${rate.textContent}`);
    width.style.setProperty('--fill', ((h - 0.01) / 0.99) * 100 + '%');
  }
  width.addEventListener('input', update);
  update();
  return {
    duration: () => 9300,
    sync: () => 1 - Math.sqrt((width.valueAsNumber - 0.01) / 0.99),
    frame(t: number) {
      width.valueAsNumber = 0.01 + 0.99 * (1 - t) ** 2;
      update();
    },
  };
}

export function mountReference(root: HTMLElement) {
  const steps = [
    '先选容易求导的部分，令 u = x。',
    '剩下的指数项连同 dx 一起，写成 dv = eˣ dx。',
    '对 dv 积分，取 v = eˣ。',
    '对 u 求微分，得到 du = dx。现在可以代入公式了。',
  ];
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
    count.textContent = `${step + 1} / ${steps.length}`;
    // WenKai has the letter x but no Unicode superscript x.
    const [before, after] = steps[step].split('ˣ');
    note.textContent = before;
    if (after !== undefined) {
      const power = document.createElement('sup');
      power.textContent = 'x';
      note.append(power, after);
    }
    range.setAttribute('aria-valuetext', steps[step]);
    range.style.setProperty('--fill', (step / (steps.length - 1)) * 100 + '%');
  }
  range.addEventListener('input', () => {
    update();
    progress = step / (steps.length - 1);
  });
  update();
  return {
    duration: () => 11500,
    sync: () => progress,
    frame(t: number) {
      progress = t;
      range.valueAsNumber = Math.min(steps.length, 1 + Math.floor(t * steps.length));
      update();
    },
  };
}
