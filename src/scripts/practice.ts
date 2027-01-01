import { evaluate, integral, variants, type Attempt } from '../lib/practice';

export function mountPractice() {
  const sheet = document.getElementById('practice')!;
  const problems = [...sheet.querySelectorAll<HTMLElement>('.problem')];
  const status = document.getElementById('attempt')!;
  const next = sheet.querySelector<HTMLButtonElement>('#another')!;
  const reason = document.getElementById('reason')!;
  const original = sheet.querySelector<HTMLDialogElement>('#original')!;
  const source = sheet.querySelector<HTMLButtonElement>('#source-question')!;
  let index = 0;
  let attempt: Attempt = 'fresh';

  source.addEventListener('click', () => original.showModal());
  source.hidden = next.hidden = false;

  function record(passed: boolean) {
    sheet.classList.toggle('won', passed);
    document.getElementById('records')!.classList.toggle('won', passed);
    document.getElementById('previous')!.textContent = passed ? '✓ 已独立答对' : '上次看过提示';
    document.getElementById('record')!.textContent = passed ? '✓ 独立过' : '待独立过';
    document.getElementById('outcome')!.textContent = passed ? '已从待复习中划掉' : '独立答对后划掉原题';
  }

  for (const problem of problems) {
    const field = problem.querySelector('fieldset')!;
    const hint = problem.querySelector<HTMLButtonElement>('.hint')!;
    const buttons = [...field.querySelectorAll('button')];
    field.disabled = hint.hidden = false;
    hint.addEventListener('click', () => {
      attempt = evaluate(attempt, 'hint');
      status.textContent = variants[index].hint;
      reason.textContent = '已看提示';
      hint.querySelector('span')!.textContent = '已看提示';
      hint.disabled = true;
      buttons.find(b => !b.disabled)!.focus({ preventScroll: true });
    });

    for (const button of buttons) {
      button.addEventListener('click', () => {
        const correct = Number(button.value) === variants[index].answer;
        const usedHint = attempt === 'hinted';
        attempt = evaluate(attempt, correct ? 'correct' : 'wrong');
        button.disabled = true;
        button.querySelector('i')!.textContent = correct ? '✓' : '×';
        if (!correct) {
          button.classList.add('wrong');
          if (usedHint) {
            hint.disabled = false;
            hint.querySelector('span')!.textContent = '再看提示';
          }
          reason.textContent = usedHint ? '已看提示并试错' : '试过其他选项';
          status.textContent = '再算一次。试错后答对，原题仍待独立完成。';
          buttons.find(b => !b.disabled)!.focus({ preventScroll: true });
          return;
        }
        field.disabled = hint.hidden = true;
        if (attempt === 'independent') {
          button.classList.add('right');
          record(true);
          reason.textContent = '一次答对';
          status.textContent = '一次答对！例 03 已从待复习中划掉。';
          next.textContent = '重新体验 ↻';
        } else {
          button.classList.add('practiced');
          reason.textContent = usedHint ? '借助提示答对' : '试错后答对';
          status.textContent = reason.textContent + '了。换道新题，再独立做一次。';
        }
        next.focus({ preventScroll: true });
      });
    }
  }

  next.addEventListener('click', () => {
    const restart = attempt === 'independent' || index === variants.length - 1;
    problems[index].hidden = true;
    index = restart ? 0 : index + 1;
    attempt = 'fresh';
    record(false);
    const problem = problems[index];
    problem.hidden = false;
    problem.querySelector('fieldset')!.disabled = false;
    const hint = problem.querySelector<HTMLButtonElement>('.hint')!;
    hint.hidden = hint.disabled = false;
    hint.querySelector('span')!.textContent = '看提示';
    const buttons = problem.querySelectorAll<HTMLButtonElement>('.answers button');
    for (const button of buttons) {
      button.disabled = false;
      button.classList.remove('right', 'wrong', 'practiced');
      button.querySelector('i')!.textContent = '';
    }
    reason.textContent = '等待作答';
    document.getElementById('current')!.textContent = integral(variants[index]);
    document.getElementById('sheet-number')!.textContent = `练习 0${index + 1}　/　0${variants.length}`;
    next.textContent = index === variants.length - 1 ? '重新体验 ↻' : '换一道 ↻';
    status.textContent = restart ? '已重置示例 · 作答仅在本页有效' : '换了新题。这次试试不看提示，一次答对。';
    buttons[0].focus({ preventScroll: true });
  });
}
