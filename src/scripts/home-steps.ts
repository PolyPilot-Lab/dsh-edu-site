// Both lessons can be scrubbed in either direction. Only the showcase owns a clock.
function captions(root: HTMLElement, slider: HTMLInputElement) {
  const lines = [...root.querySelectorAll<HTMLElement>('[data-line]')];
  let current = -1;
  return (index: number) => {
    if (current === index) return;
    current = index;
    lines.forEach((line, i) => { line.hidden = i !== index; });
    const line = lines[index];
    line.id ||= slider.id + '-line-' + index;
    slider.setAttribute('aria-describedby', line.id);
  };
}

export function mountHomeVoice(root: HTMLElement) {
  const slider = root.querySelector<HTMLInputElement>('#home-voice-step')!;
  const pieces = [...root.querySelectorAll<HTMLElement | SVGElement>('[data-build]')];
  const count = root.querySelector<HTMLElement>('[data-count]')!;
  const caption = captions(root, slider);
  const total = Number(slider.max);
  let step = 0;
  let progress = 0;
  function show(next: number) {
    if (step === next) return;
    step = next;
    slider.value = count.textContent = String(step);
    slider.style.setProperty('--fill', ((step - 1) / (total - 1)) * 100 + '%');
    slider.setAttribute('aria-valuetext', '第 ' + step + ' 步，共 ' + total + ' 步');
    caption(step - 1);
    pieces.forEach(piece => piece.toggleAttribute('data-pending', Number(piece.dataset.build) > step));
  }
  slider.addEventListener('input', () => {
    progress = (slider.valueAsNumber - 1) / (total - 1);
    show(slider.valueAsNumber);
  });
  show(1);
  slider.parentElement!.hidden = false;
  return {
    frame(value: number) {
      progress = value;
      show(Math.min(total, 1 + Math.floor(progress * total)));
    },
    duration: () => 12000,
    sync: () => progress,
  };
}

export function mountHomeScratch(root: HTMLElement) {
  const slider = root.querySelector<HTMLInputElement>('#home-scratch-split')!;
  const caption = captions(root, slider);
  let progress = 0;
  let previous = -1;
  function show(percent: number) {
    if (previous === percent) return;
    previous = percent;
    slider.value = String(percent);
    slider.parentElement!.style.setProperty('--portion', String(percent / 100));
    slider.setAttribute('aria-valuetext', percent + '% 批注');
    caption(percent < 40 ? 0 : percent < 86 ? 1 : 2);
  }
  slider.addEventListener('input', () => {
    progress = slider.valueAsNumber / 100 * 0.8;
    show(slider.valueAsNumber);
  });
  show(0);
  slider.hidden = false;
  root.querySelector<HTMLElement>('.seam')!.hidden = false;
  const choices = root.querySelector<HTMLElement>('.capacity')!;
  const buttons = choices.querySelectorAll('button');
  const markers = root.querySelectorAll<SVGGElement>('[data-cap]');
  const results = root.querySelectorAll<HTMLElement>('[data-result]');
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      buttons.forEach((other, i) => {
        other.setAttribute('aria-pressed', String(i === index));
        markers[i].style.display = i === index ? '' : 'none';
        results[i].hidden = i !== index;
      });
    });
  });
  choices.hidden = false;
  return {
    frame(value: number) {
      progress = value;
      // Reserve the last fifth for reading the correction.
      show(Math.min(100, Math.round(progress * 125)));
    },
    duration: () => 10000,
    sync: () => progress,
  };
}
