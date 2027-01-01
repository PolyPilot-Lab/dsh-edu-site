export function mountDemo(suspendBoard: () => void) {
  const watch = document.querySelector<HTMLAnchorElement>('#watch-demo')!;
  const dialog = document.querySelector<HTMLDialogElement>('#client-demo')!;
  const film = dialog.querySelector('video')!;
  if (!dialog.showModal) return;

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
    dialog.showModal();
    suspendBoard();
    film.src = tall ? watch.dataset.tall! : watch.href;
    play();
  });

  dialog.querySelector('#demo-lesson')!.addEventListener('click', () => {
    film.currentTime = 286 / 30;
    play();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    film.pause();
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
