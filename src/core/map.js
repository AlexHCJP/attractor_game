// World map: one point per level along a winding road (canvas coordinates).
export const MAP_POINTS = [
  [40, 230], [130, 230], [220, 230], [310, 230], [400, 230],    // village road
  [432, 134], [332, 134], [232, 134], [132, 134],               // over the bridge, back west
  [52, 86], [152, 78], [262, 78], [404, 66],                    // up to the castle
];

export const MAP_DISTANCES = MAP_POINTS.reduce((distances, [x, y], index) => {
  const previous = MAP_POINTS[index - 1];
  distances.push(previous ? distances[index - 1] + Math.hypot(x - previous[0], y - previous[1]) : 0);
  return distances;
}, []);

/** Find a position along the road, including the bends between levels. */
export function roadPosition(distance) {
  const end = MAP_DISTANCES.findIndex((stop) => stop > distance);
  if (distance <= 0) return MAP_POINTS[0];
  if (end < 0) return MAP_POINTS.at(-1);
  const [x, y] = MAP_POINTS[end - 1];
  const [nextX, nextY] = MAP_POINTS[end];
  const t = (distance - MAP_DISTANCES[end - 1]) / (MAP_DISTANCES[end] - MAP_DISTANCES[end - 1]);
  return [x + (nextX - x) * t, y + (nextY - y) * t];
}

/** Move one point along the road, never past the last open level. */
export const step = (at, dir, unlocked) => Math.max(0, Math.min(unlocked, at + dir));
