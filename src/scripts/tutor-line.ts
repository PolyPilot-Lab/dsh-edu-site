import { criticalTick } from '../lib/refraction';

const matrix = [
  '三个方程，就一定有三个主元吗？',
  '先把第一个主元化为 1。',
  '消去第二行的 x，留下什么约束？',
  '后两行是独立的方程吗？',
  '两行重合，下一步会出现什么？',
  '零行代表矛盾，还是重复信息？',
  '只有两个主元。让 z 自由变化试试。',
];
const traversal = [
  '先确定哪个点的最短距离？',
  'E 已经有距离了，能停吗？',
  '经 B 到 D 的路径值得保留吗？',
  '沿 D 松弛，E 的前驱变成了谁？',
  '确定节点的顺序和最短路一样吗？',
];
const passage = [
  '什么条件允许用面积比算亮度变化？',
  '如果行星只擦过星盘边缘呢？',
  '下降的 0.8% 是以谁为分母？',
  '去掉伴星的光，半径比会变大吗？',
];

// Use slider values so reversing a lesson also restores the corresponding cue.
export function tutorLine(id: string, value: number) {
  switch (id) {
    case 'home-fourier':
      if (value <= 4) return '先看第一次跳跃后的波峰。它高出了多少？';
      if (value <= 10) return '尖峰变窄时，峰高是否也趋近于零？';
      return '过冲仍接近跳跃高度的 9%。这就是吉布斯现象。';
    case 'home-bayes':
      if (value < 5) return '报警的芯片里，误报是不是更多？';
      if (value === 5) return '两种报警一样多，后验概率正好是 50%。';
      return '已知报警，分母还该用全部芯片吗？';
    case 'home-matrix':
      return matrix[value];
    case 'home-voice-step':
      return traversal[value - 1];
    case 'home-incidence':
      if (value === 0) return '垂直入射时，两角各是多少？';
      if (value < criticalTick) return '光从水射向空气，折射角更大还是更小？';
      if (value === criticalTick) return '到达临界角，折射光恰好沿界面传播。';
      return '正弦值不能大于 1。此时还有折射光线吗？';
    case 'home-scratch-split':
      if (value < 40) return '两厂的成本相同，产量就一定相同吗？';
      if (value < 86) return '把第③步代回乙的利润函数，检查一阶条件。';
      return '甲的产能提高到多少，约束才不再影响均衡？';
    case 'home-reference':
      return passage[value - 1];
  }
}
