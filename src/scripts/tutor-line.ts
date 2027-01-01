const matrix = [
  '先找出等号右边的那一列。',
  '第二行开头的 2 去哪儿了？',
  '第三行也从零开始了。',
  '再看第三行的第二个数。',
  '为什么整行都要除以 3？',
  '现在回头看第二行。',
  '把这组解代回原式试试。',
];
const traversal = [
  'A 的两个邻点，谁先入队？',
  '刚发现 D，为什么先轮到 C？',
  '第 1 层走完了。现在队首是谁？',
  'D 的邻点 B 还要入队吗？',
  '队列空了。这张图一共有几层？',
];
const notice = [
  '开门和开讲是同一时间吗？',
  '讲座几点开始？',
  '哪两个词说的是最晚入场？',
  'before 表示往前还是往后推？',
];

// Use slider values so reversing a lesson also restores the corresponding cue.
export function tutorLine(id: string, value: number) {
  switch (id) {
    case 'home-fourier':
      if (value <= 4) return '对照虚线，哪里最不像方波？';
      if (value <= 10) return '波形变平了，拐角呢？';
      return '看，拐角旁还有小尖峰！';
    case 'home-bayes':
      if (value <= 5) return '先比一比，两种阳性各有多少人？';
      if (value <= 25) return '患病率变了，哪块区域在变宽？';
      return '算概率时，分母该用哪群人？';
    case 'home-matrix':
      return matrix[value];
    case 'home-voice-step':
      return traversal[value - 1];
    case 'home-incidence':
      if (value === 0) return '垂直入水时，光线转弯了吗？';
      if (value <= 25) return '沿着光线看，入水后偏向哪边？';
      if (value === 40) return '折射角比起始读数的两倍大还是小？';
      if (value <= 50) return '调到 40°，和起始读数比一比。';
      return '水里的光线更靠近哪条虚线？';
    case 'home-scratch-split':
      if (value < 40) return '先算一算，每杯能留下多少钱？';
      if (value < 86) return '看第③步，草稿少减了哪一笔？';
      return '扣掉摊位费，每杯实际赚多少？';
    case 'home-reference':
      return notice[value - 1];
  }
}
