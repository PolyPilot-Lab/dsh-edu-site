import { checkAnswer, evaluate, integral, variants, type Attempt } from '../lib/practice';
import { mountWhiteboard } from './whiteboard';
import { mountSharedDesk } from './shared-desk';
import { mountDemo } from './demo';

export function mountPractice() {
  const quiz = document.getElementById('retest')!;
  const problems = [...quiz.querySelectorAll<HTMLElement>('.problem')];
  const status = document.getElementById('attempt')!;
  const next = quiz.querySelector<HTMLButtonElement>('#another')!;
  const input = quiz.querySelector<HTMLInputElement>('#result')!;
  const form = quiz.querySelector('form')!;
  const submit = form.querySelector('button')!;
  const hint = quiz.querySelector<HTMLButtonElement>('.hint')!;
  const reason = document.getElementById('reason')!;
  const counter = document.getElementById('sheet-number')!;
  const title = counter.textContent!;
  const board = document.getElementById('board')!;
  const start = document.getElementById('try-it')!;
  let index = 0;
  let attempt: Attempt = 'fresh';

  const desk = mountSharedDesk();
  const lesson = mountWhiteboard(desk.board);
  mountDemo(lesson.suspend);
  const count = () => {
    counter.textContent = `独立复测　0${index + 1} / 0${variants.length}`;
  };

  start.addEventListener('click', () => {
    lesson.leave();
    board.hidden = true;
    quiz.hidden = false;
    desk.retest(input.disabled ? 'solved' : 'trying');
    count();
    (input.disabled ? next : input).focus({ preventScroll: true });
  });
  quiz.querySelector('#back-board')!.addEventListener('click', () => {
    quiz.hidden = true;
    board.hidden = false;
    desk.retest();
    counter.textContent = title;
    start.focus({ preventScroll: true });
  });

  function record(passed: boolean) {
    quiz.classList.toggle('won', passed);
    document.getElementById('records')!.classList.toggle('won', passed);
    document.getElementById('previous')!.textContent = passed ? '✓ 已独立答对' : '独立复测';
    document.getElementById('record')!.textContent = passed ? '✓ 独立过' : '待独立过';
    document.getElementById('outcome')!.textContent = passed ? '已从待复习中划掉' : '独立答对后划掉原题';
  }

  hint.addEventListener('click', () => {
    attempt = evaluate(attempt, 'hint');
    status.textContent = variants[index].hint;
    reason.textContent = '已看提示';
    input.focus({ preventScroll: true });
  });

  input.addEventListener('input', () => input.removeAttribute('aria-invalid'));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (input.disabled) return;
    const verdict = checkAnswer(input.value, variants[index].answer);
    if (verdict === 'invalid') {
      input.setAttribute('aria-invalid', 'true');
      status.textContent = '请输入一个整数或小数。这次不计入作答。';
      input.focus();
      return;
    }
    const usedHint = attempt === 'hinted';
    attempt = evaluate(attempt, verdict);
    if (verdict === 'wrong') {
      input.setAttribute('aria-invalid', 'true');
      reason.textContent = usedHint ? '已看提示并试错' : '试过其他答案';
      status.textContent = '再算一次，注意积分的上下限。';
      input.focus();
      input.select();
      return;
    }
    input.removeAttribute('aria-invalid');
    input.disabled = submit.disabled = hint.hidden = true;
    desk.retest('solved');
    submit.textContent = '✓ 答对了';
    if (attempt === 'independent') {
      record(true);
      reason.textContent = '一次答对';
      status.textContent = '一次答对！例 03 已从待复习中划掉。';
      next.textContent = '重新体验';
    } else {
      reason.textContent = usedHint ? '借助提示答对' : '试错后答对';
      status.textContent = reason.textContent + '了。换道新题，再独立做一次。';
    }
    next.focus({ preventScroll: true });
  });

  next.addEventListener('click', () => {
    const restart = attempt === 'independent' || index === variants.length - 1;
    problems[index].hidden = true;
    index = restart ? 0 : index + 1;
    attempt = 'fresh';
    record(false);
    problems[index].hidden = false;
    input.disabled = submit.disabled = hint.hidden = false;
    desk.retest('trying');
    input.removeAttribute('aria-invalid');
    input.value = '';
    submit.textContent = '核对答案';
    reason.textContent = '尚未作答';
    document.getElementById('current')!.textContent = integral(variants[index]);
    count();
    next.textContent = index === variants.length - 1 ? '重新体验' : '换一道 →';
    status.textContent = restart ? '已重置示例 · 作答仅在本页有效' : '换了新题。这次试试不看提示，一次答对。';
    input.focus({ preventScroll: true });
  });
}
