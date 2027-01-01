import type { BoardStep } from './whiteboard';

export function mountSharedDesk() {
  const pet = document.querySelector<HTMLButtonElement>('#pet')!;
  const name = document.getElementById('whom')!;
  const cue = document.getElementById('cue')!;
  const reply = document.getElementById('desk-reply')!;
  const lines = {
    intro: ['先看红点怎么走。', '我来盯着它下面的阴影！'],
    start: ['记住这块金色的面积。', '把红点往右拖一点试试。'],
    moving: ['红点下方，哪一块在变？', '我把多出的面积涂了斜线。'],
    double: [cue.textContent!, '比一比，斜线和金色哪块大？'],
    bars: ['矩形越窄，误差会怎样变？', '看看矩形顶边和曲线的空隙。'],
    trying: ['这次，先自己试试看。', '我先放下笔，等你算完。'],
    solved: ['算对了，要再试一道吗？', '这题做完啦，击个掌！'],
  };
  let board: BoardStep = 'double';
  let step: keyof typeof lines = board;
  let pipi = false;

  function speak() {
    reply.textContent = '';
    name.textContent = pipi ? '皮皮' : '溟月';
    cue.textContent = lines[step][pipi ? 1 : 0];
    pet.setAttribute('aria-pressed', String(pipi));
  }

  pet.hidden = false;
  pet.addEventListener('click', () => {
    pipi = !pipi;
    speak();
    // Only the requested reply is announced, never autoplay or slider updates.
    reply.textContent = name.textContent + '，' + cue.textContent;
  });

  return {
    board(next: BoardStep) {
      if (board === next) return;
      if (next === 'bars' || board === 'bars') pipi = false;
      step = board = next;
      speak();
    },
    // During a retest neither speaker gives hints. The existing hint button
    // remains the only way to ask for help and records that in the attempt.
    retest(state?: 'trying' | 'solved') {
      step = state ?? board;
      pipi = false;
      speak();
    },
  };
}
