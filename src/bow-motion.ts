// Head guides in the shared 1024 × 1536 canvas. The lower body stays anchored.
export const headGuides = [
  [414, 95, 752, 460], [324, 154, 680, 486], [245, 215, 621, 518],
  [205, 244, 586, 550], [171, 278, 538, 560], [160, 295, 523, 590],
  [133, 357, 494, 627], [103, 433, 458, 710], [110, 526, 453, 786],
];
export const bowDuration = 3200;
const depths = headGuides.map(g => (g[1] - headGuides[0][1]) / (headGuides[8][1] - headGuides[0][1]));
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
export function sampleBow(elapsed: number) {
  const done = elapsed >= bowDuration * 3;
  const time = Math.max(0, elapsed) % bowDuration;
  const depth = done ? 0 : time < 1150 ? ease(time / 1150)
    : time < 1850 ? 1 : time < 2950 ? 1 - ease((time - 1850) / 1100) : 0;
  let from = 0;
  while (from < depths.length - 2 && depth > depths[from + 1]) from++;
  return { from, to: from + 1, mix: (depth - depths[from]) / (depths[from + 1] - depths[from]),
    step: Math.min(2, Math.floor(Math.max(0, elapsed) / bowDuration)), done };
}
export function poseMesh(index: number) {
  const [left, top, right, bottom] = headGuides[index];
  const rows = [0, top - 35, top, top + (bottom - top) / 3, top + (bottom - top) * 2 / 3,
    bottom, (bottom + 1180) / 2, 1180, 1300, 1470, 1536];
  const neutral = [0, 80, 180, 320, 480, 640, 800, 920, 1024];
  const head = [0, left * .35, left * .75, left, left + (right - left) / 3,
    left + (right - left) * 2 / 3, right, (right + 1024) / 2, 1024];
  const points = rows.flatMap(y => {
    const weight = y <= bottom ? 1 : Math.max(0, (1180 - y) / (1180 - bottom));
    return head.map((x, i) => [neutral[i] + (x - neutral[i]) * weight, y]);
  });
  const triangles: number[][] = [];
  for (let row = 0; row < rows.length - 1; row++) for (let col = 0; col < head.length - 1; col++) {
    const p = row * head.length + col;
    for (const i of [p, p + 1, p + head.length, p + 1, p + head.length + 1, p + head.length]) triangles.push(points[i]);
  }
  return triangles;
}
