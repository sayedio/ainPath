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

/**
 * After the overall stretch, each box is set on its own lines of text: from the first row of letters
 * it touches to the last one. A box that touches no clear text stays where it is.
 */
export function snapToText(grey: ArrayLike<number>, w: number, h: number, box: Box): Box {
  const [x1, y1, x2, y2] = box;
  const from = Math.max(0, Math.floor(x1 * w)), to = Math.min(w - 1, Math.ceil(x2 * w));
  const reach = Math.ceil(0.03 * h);
  const top = Math.max(0, Math.floor(y1 * h) - reach), end = Math.min(h, Math.ceil(y2 * h) + reach);
  if (to - from < 4 || end - top < 4) return box;
  const ink: number[] = [];
  for (let y = top; y < end; y++) {
    let sum = 0;
    for (let x = from; x < to; x++) {
      const d = Math.abs(grey[y * w + x + 1] - grey[y * w + x]);
      if (d > 14) sum += Math.min(90, d); // paper grain and soft shadows are not letters
    }
    ink.push(sum / (to - from));
  }
  const strong = [...ink].sort((a, b) => b - a)[Math.floor(ink.length * 0.1)];
  if (strong < 1.5) return box;
  // Runs of rows with letters in them.
  const runs: [number, number][] = [];
  for (let i = 0; i < ink.length; i++) {
    if (ink[i] < strong * 0.22) continue;
    const last = runs.at(-1);
    if (last && i - last[1] <= 3) last[1] = i;
    else runs.push([i, i]);
  }
  const a = y1 * h - top, b = y2 * h - top;
  const mine = runs.filter(([s, e]) => {
    const shared = Math.min(e, b) - Math.max(s, a);
    return shared > 0 && shared >= (e - s + 1) * 0.4;
  });
  if (!mine.length) return box;
  const pad = 0.006 * h;
  const ny1 = (mine[0][0] + top - pad) / h, ny2 = (mine.at(-1)![1] + 1 + top + pad) / h;
  return ny2 - ny1 > (y2 - y1) * 1.7 ? box : [x1, Math.max(0, ny1), x2, Math.min(1, ny2)];
}

export function placeBoxes(grey: ArrayLike<number>, w: number, h: number, boxes: Box[]): Box[] {
  const fit = fitRows(grey, w, h, boxes);
  return boxes.map((b) => snapToText(grey, w, h, applyFit(b, fit)));
}
