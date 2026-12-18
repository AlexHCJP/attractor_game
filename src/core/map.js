// World map: one metro station per level (canvas coordinates).
export const MAP_POINTS = [
  [39, 238], [139, 238], [239, 238], [339, 238], [434, 238],
  [365, 184], [270, 184], [175, 184], [80, 184],
  [146, 129], [237, 129], [330, 129], [426, 129],
];

export const MAP_DISTANCES = MAP_POINTS.reduce((distances, [x, y], index) => {
  const previous = MAP_POINTS[index - 1];
  distances.push(previous ? distances[index - 1] + Math.hypot(x - previous[0], y - previous[1]) : 0);
  return distances;
}, []);

/** Find a position along the metro route, including the bends between levels. */
export function routePosition(distance) {
  const end = MAP_DISTANCES.findIndex((stop) => stop > distance);
  if (distance <= 0) return MAP_POINTS[0];
  if (end < 0) return MAP_POINTS.at(-1);
  const [x, y] = MAP_POINTS[end - 1];
  const [nextX, nextY] = MAP_POINTS[end];
  const t = (distance - MAP_DISTANCES[end - 1]) / (MAP_DISTANCES[end] - MAP_DISTANCES[end - 1]);
  return [x + (nextX - x) * t, y + (nextY - y) * t];
}

/** Move one station along the route, never past the last open level. */
export const step = (at, dir, unlocked) => Math.max(0, Math.min(unlocked, at + dir));
