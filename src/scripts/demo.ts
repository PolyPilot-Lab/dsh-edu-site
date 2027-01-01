// First frame of each measured harmonic count in both 30 fps cuts.
// The drag eases in and out, so linear interpolation would miss the knob.
const termFrames = [403, 412, 423, 434, 443, 451, 458, 464, 469, 474, 479, 484, 489, 495, 501];
const dragEnd = 523;
const fps = 30;

export function mountDemo(suspendBoard: () => void) {
  const watch = document.querySelector<HTMLAnchorElement>('#watch-demo')!;
  const dialog = document.querySelector<HTMLDialogElement>('#client-demo')!;
  const film = dialog.querySelector('video')!;
  if (!dialog.showModal) return;

  const lesson = dialog.querySelector<HTMLButtonElement>('#demo-lesson')!;
  const explore = dialog.querySelector<HTMLButtonElement>('#demo-try')!;
  const title = dialog.querySelector('#demo-title')!;
  const note = dialog.querySelector('#demo-note')!;
  const filmTitle = title.textContent;
  const filmNote = note.textContent;
  const lab = dialog.querySelector<HTMLElement>('#film-lab')!;
  const panel = document.getElementById('home-panel-fourier')!;
  const slider = panel.querySelector<HTMLInputElement>('#home-fourier')!;
  let previousValue = '';
  let edited = false;

  // Preview changes do not bubble. A real edit counts even if the slider
  // returns to the suggested value before the visitor resumes the film.
  lab.addEventListener('input', () => { edited = true; });
  // Match home-tools locally to keep the two homepage scripts inline.
  // Pressing a key at a range limit does not fire input.
  lab.addEventListener('keydown', (event) => {
    if (event.target === slider && /^(Arrow(Left|Right|Up|Down)|Home|End|PageUp|PageDown)$/.test(event.key))
      edited = true;
  });

  function setTerms(value: string) {
    if (slider.value === value) return;
    slider.value = value;
    // Redraw the waveform without treating a preview as a manual homepage edit.
    slider.dispatchEvent(new Event('input'));
  }

  // Borrow the live controls, leaving the homepage's selected lab and ARIA tabs in place.
  function showLab(active: boolean) {
    const showingLab = !lab.hidden;
    if (active === showingLab) return;
    if (active) {
      film.pause();
      previousValue = slider.value;
      lab.replaceChildren(...panel.childNodes);
      const frame = Math.floor(film.currentTime * fps);
      if (frame >= termFrames[0] && frame < dragEnd) {
        setTerms(String(termFrames.filter((first) => first <= frame).length));
      }
      edited = false;
    } else {
      if (!edited) setTerms(previousValue);
      panel.replaceChildren(...lab.childNodes);
      // Let the homepage's own player keep a manual adjustment on return.
      if (edited) slider.dispatchEvent(new Event('input', { bubbles: true }));
    }
    lab.hidden = !active;
    film.hidden = lesson.hidden = active;
    title.textContent = active ? '傅里叶合成' : filmTitle;
    note.textContent = active ? '拖动滑块，叠加 1 到 15 项' : filmNote;
    explore.textContent = active ? (film.ended ? '重播演示' : '继续观看') : '动手试试';
    explore.setAttribute('aria-expanded', String(active));
    if (active) slider.focus({ preventScroll: true });
  }

  function play() {
    // If autoplay is restricted, leave the native play control available.
    void film.play().catch(() => {});
  }

  watch.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // Pick one cut per viewing. Rotating a device must not restart the film.
    const tall = matchMedia('(orientation: portrait)').matches;
    dialog.classList.toggle('tall', tall);
    showLab(false);
    explore.classList.remove('ready');
    dialog.showModal();
    suspendBoard();
    film.src = tall ? watch.dataset.tall! : watch.href;
    play();
  });

  film.addEventListener('timeupdate', () => {
    explore.classList.toggle('ready', film.currentTime >= termFrames[0] / fps);
  });
  explore.addEventListener('click', () => {
    showLab(lab.hidden);
    if (lab.hidden) play();
  });
  lesson.addEventListener('click', () => {
    film.currentTime = 268 / fps;
    play();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    film.pause();
    showLab(false);
    film.removeAttribute('src');
    film.load();
    watch.focus({ preventScroll: true });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && dialog.open) film.pause();
  });
  window.addEventListener('pagehide', () => {
    if (dialog.open) {
      film.pause();
      dialog.close();
    }
  });
}
