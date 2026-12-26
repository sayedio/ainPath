import { describe, expect, it } from "vitest";
import { placeBoxes, snapToText, type Box } from "@/lib/fit-boxes";

const W = 300, H = 640;
/** White paper with dark letters (thin upright strokes) in the given rows and columns. */
function page(rows: [number, number, number, number][]) {
  const grey = new Uint8Array(W * H).fill(245);
  for (const [x1, y1, x2, y2] of rows)
    for (let y = y1; y < y2; y++) for (let x = x1; x < x2; x += 4) grey[y * W + x] = 40;
  return grey;
}
const box = (x1: number, y1: number, x2: number, y2: number): Box => [x1 / W, y1 / H, x2 / W, y2 / H];
const rows = ([, y1, , y2]: Box) => [Math.round(y1 * H), Math.round(y2 * H)];

describe("marks on the picture", () => {
  it("sets a box that sits too high on its own two lines of text", () => {
    const grey = page([[20, 200, 180, 212], [20, 222, 160, 234], [20, 270, 180, 282]]);
    const [top, end] = rows(snapToText(grey, W, H, box(16, 188, 190, 228)));
    expect(top).toBeGreaterThanOrEqual(195);
    expect(top).toBeLessThanOrEqual(200);
    expect(end).toBeGreaterThanOrEqual(234);
    expect(end).toBeLessThanOrEqual(240);
  });

  it("does not take in the next bubble", () => {
    const grey = page([[20, 200, 180, 212], [20, 240, 180, 252]]);
    expect(rows(snapToText(grey, W, H, box(16, 195, 190, 217)))[1]).toBeLessThan(230);
  });

  it("leaves a box alone where there is no text", () => {
    const b = box(16, 300, 190, 330);
    expect(snapToText(page([[20, 200, 180, 212]]), W, H, b)).toEqual(b);
  });

  it("corrects a whole set that drifts upwards", () => {
    const at = [120, 200, 280, 360, 440];
    const grey = page(at.map((y) => [30, y, 220, y + 12]));
    const placed = placeBoxes(grey, W, H, at.map((y) => box(26, y * 0.955, 226, (y + 14) * 0.955)));
    placed.forEach((b, i) => {
      const [top, end] = rows(b);
      expect(top).toBeLessThanOrEqual(at[i]);
      expect(end).toBeGreaterThanOrEqual(at[i] + 12);
      expect(end - top).toBeLessThan(26);
    });
  });
});
