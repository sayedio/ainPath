/**
 * The vision model's boxes drift a little, all in the same direction: on photos they sit a few percent
 * too high. This stretches the whole set until the boxes lie on the text, which shows up in the picture
 * as sharp left-to-right changes in brightness. Plain arithmetic, a few milliseconds, no AI.
 */
export type Box = [number, number, number, number];
export type Fit = { scale: number; shift: number };
export const NO_FIT: Fit = { scale: 1, shift: 0 };

export function fitRows(grey: ArrayLike<number>, w: number, h: number, boxes: Box[]): Fit {
  if (boxes.length < 3) return NO_FIT;
  // For each box: how much "ink" every row of the picture has in that box's columns, as running totals.
  const ink = boxes.map(([x1, , x2]) => {
    const from = Math.max(0, Math.floor(x1 * w)), to = Math.min(w - 1, Math.ceil(x2 * w));
    const total = new Float64Array(h + 1);
    for (let y = 0; y < h; y++) {
      let sum = 0;
      for (let x = from; x < to; x++) sum += Math.min(80, Math.abs(grey[y * w + x + 1] - grey[y * w + x]));
      total[y + 1] = total[y] + sum / Math.max(1, to - from);
    }
    return total;
  });
  const between = (total: Float64Array, a: number, b: number) => {
    const top = Math.max(0, Math.min(h, Math.round(a * h))), end = Math.max(0, Math.min(h, Math.round(b * h)));
    return end > top ? (total[end] - total[top]) / (end - top) : 0;
  };
  let best = NO_FIT, bestScore = -Infinity;
  for (let scale = 0.96; scale <= 1.121; scale += 0.005)
    for (let shift = -0.02; shift <= 0.031; shift += 0.005) {
      let score = 0;
      boxes.forEach(([, y1, , y2], i) => {
        const a = y1 * scale + shift, b = y2 * scale + shift, edge = (b - a) * 0.35;
        // Text inside the box counts for it, text cut by its top or bottom edge counts against it.
        score += between(ink[i], a, b) - 0.7 * (between(ink[i], a - edge, a) + between(ink[i], b, b + edge));
      });
      score = score / boxes.length - 6 * Math.abs(scale - 1) - 6 * Math.abs(shift);
      if (score > bestScore) [best, bestScore] = [{ scale, shift }, score];
    }
  return best;
}

export const applyFit = ([x1, y1, x2, y2]: Box, { scale, shift }: Fit): Box => {
  const y = (v: number) => Math.min(1, Math.max(0, v * scale + shift));
  return [x1, y(y1), x2, y(y2)];
};
