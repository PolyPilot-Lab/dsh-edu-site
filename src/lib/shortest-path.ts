export const vertices = ['A', 'B', 'C', 'D', 'E'] as const;
type Vertex = typeof vertices[number];
export const edges: [Vertex, Vertex, number][] = [
  ['A', 'B', 7], ['A', 'C', 2], ['B', 'C', 1], ['B', 'D', 4],
  ['C', 'D', 3], ['C', 'E', 8], ['D', 'E', 1],
];

// Build the five board states at compile time. In particular, reaching E and
// settling E are different steps, and the predecessor of E changes in between.
function dijkstra() {
  const open = new Set(vertices);
  const distance = { A: 0, B: Infinity, C: Infinity, D: Infinity, E: Infinity };
  const previous: Partial<Record<Vertex, Vertex>> = {};
  const steps = [];
  while (open.size) {
    const node = [...open].reduce((a, b) => distance[a] <= distance[b] ? a : b);
    open.delete(node);
    for (const [a, b, weight] of edges) {
      if (node !== a && node !== b) continue;
      const next = node === a ? b : a;
      const via = distance[node] + weight;
      if (open.has(next) && via < distance[next]) {
        distance[next] = via;
        previous[next] = node;
      }
    }
    const route: Vertex[] = [];
    if (previous.E) {
      for (let v: Vertex | undefined = 'E'; v; v = previous[v]) route.unshift(v);
    }
    steps.push({ node, distance: { ...distance }, route });
  }
  return steps;
}

export const steps = dijkstra();
