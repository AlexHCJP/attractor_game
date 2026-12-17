// World map: one point per level along a winding road (canvas coordinates).
export const MAP_POINTS = [
  [40, 230], [130, 230], [220, 230], [310, 230], [400, 230],    // village road
  [432, 134], [332, 134], [232, 134], [132, 134],               // over the bridge, back west
  [52, 86], [152, 78], [262, 78], [404, 66],                    // up to the castle
];

/** Move one point along the road, never past the last open level. */
export const step = (at, dir, unlocked) => Math.max(0, Math.min(unlocked, at + dir));
