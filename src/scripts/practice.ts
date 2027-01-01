import { evaluate, variants, type Attempt } from '../lib/practice';

export function mountPractice() {
  const sheet = document.getElementById('practice')!;
  const problems = [...sheet.querySelectorAll<HTMLElement>('.problem')];
  const status = document.getElementById('attempt')!;
  const instruction = status.textContent!;
  const hint = document.getElementById('hint') as HTMLButtonElement;
  const next = document.getElementById('another') as HTMLButtonElement;
  const reason = document.getElementById('reason')!;
  let index = 0;
  let attempt: Attempt = 'fresh';

  function record(passed: boolean) {
    for (const badge of document.querySelectorAll<HTMLElement>('[data-record]')) {
      badge.classList.toggle('passed', passed);
      badge.textContent = passed ? '独立过' : '待独立过';
    }
    reason.textContent = passed ? '新题独立答对' : '原题看过提示';
  }

  sheet.querySelector<HTMLElement>('.question-actions')!.hidden = false;
  for (const fieldset of sheet.querySelectorAll('fieldset')) fieldset.disabled = false;

  for (const button of sheet.querySelectorAll<HTMLButtonElement>('.answers button')) {
    button.addEventListener('click', () => {
      const correct = Number(button.value) === variants[index].answer;
      const tried = attempt === 'missed';
      attempt = evaluate(attempt, correct ? 'correct' : 'wrong');
      button.classList.add(correct ? 'right' : 'wrong');
      button.disabled = true;
      if (!correct) {
        status.textContent = '再算一次。试错后答对，原题仍待独立完成。';
        problems[index].querySelector<HTMLButtonElement>('.answers button:enabled')!.focus({ preventScroll: true });
        return;
      }
      problems[index].querySelector('fieldset')!.disabled = true;
      hint.hidden = true;
      if (attempt === 'independent') {
        record(true);
        status.textContent = '一次答对！原题也记为「独立过」。';
        next.textContent = '重新体验 ↻';
      } else {
        status.textContent = tried ? '这次试过其他选项。换道新题，独立答对再划掉。'
          : '答对了。这次看过提示，原题仍待独立完成。';
      }
      next.focus({ preventScroll: true });
    });
  }

  hint.addEventListener('click', () => {
    attempt = evaluate(attempt, 'hint');
    status.textContent = variants[index].hint;
    reason.textContent = '本题已看提示';
  });

  next.addEventListener('click', () => {
    const restart = attempt === 'independent' || index === variants.length - 1;
    problems[index].hidden = true;
    index = restart ? 0 : index + 1;
    if (restart) record(false);
    attempt = 'fresh';
    const problem = problems[index];
    problem.hidden = false;
    problem.querySelector('fieldset')!.disabled = false;
    const buttons = problem.querySelectorAll('button');
    for (const button of buttons) {
      button.disabled = false;
      button.classList.remove('right', 'wrong');
    }
    hint.hidden = false;
    if (!restart) reason.textContent = '原题看过提示';
    next.textContent = index === variants.length - 1 ? '重新体验 ↻' : '换一道 ↻';
    document.getElementById('sheet-number')!.textContent = `变式 0${index + 1} / 0${variants.length}`;
    status.textContent = restart ? '已重置示例。' + instruction : '换了新题。这次试试不看提示，一次答对。';
    buttons[0].focus({ preventScroll: true });
  });
}
