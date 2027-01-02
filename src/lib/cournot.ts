// Simultaneous quantity choice. Demand P = 120 − x − y, both marginal
// costs are 12. Only firm X has a capacity limit, K ≥ 0.
export const netDemand = 120 - 12;
export const symmetric = netDemand / 3;

export function equilibrium(capacity: number) {
  const x = Math.min(capacity, symmetric);
  const y = (netDemand - x) / 2;
  return { x, y, price: 120 - x - y, marginalProfit: netDemand - 2 * x - y };
}
