const matrix = [
  '先找出等号右边的那一列。',
  '第二行开头的 2 去哪儿了？',
  '第三行也从零开始了。',
  '再看第三行的第二个数。',
  '为什么整行都要除以 3？',
  '现在回头看第二行。',
  '把这组解代回原式试试。',
];
const square = [
  '先看一条边，哪段是 a？',
  '左上角的两条边一样长吗？',
  '右上角这块，长和宽各是多少？',
  '左下角这块，你见过吗？',
  '最后一块补上了。数数有几个 ab？',
];
const integral = [
  '哪个因子求导后更简单？',
  '剩下的部分记得带上 dx。',
  '对照公式，v 是怎么来的？',
  '找到 du 了吗？先自己算一遍。',
];

// Use slider values, not elapsed time. The area exercise runs backwards and
// the scratch demo holds its last frame for reading.
export function tutorLine(id: string, value: number) {
  switch (id) {
    case 'home-fourier':
      if (value <= 4) return '对照虚线，哪里最不像方波？';
      if (value <= 10) return '波形变平了，拐角呢？';
      return '看，拐角旁还有小尖峰！';
    case 'home-bayes':
      if (value <= 5) return '先比一比，两种阳性各有多少人？';
      if (value <= 25) return '患病率变了，哪块颜色在变宽？';
      return '算概率时，分母该用哪群人？';
    case 'home-matrix':
      return matrix[value];
    case 'home-voice-step':
      return square[value - 1];
    case 'home-delta':
      if (value > 0.5) return '上限往右挪，多出来的是哪一块？';
      if (value > 0.1) return '把金色窄条摊平，会有多高？';
      return '虚线越来越靠近哪个点？';
    case 'home-scratch-split':
      if (value < 40) return '先别看红笔，你觉得哪一步可疑？';
      if (value < 86) return '从②到③，负号去哪儿了？';
      return '把改完的结果代回去，等式成立吗？';
    case 'home-reference':
      return integral[value - 1];
  }
}
