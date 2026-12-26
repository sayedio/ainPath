import { expect, it } from "vitest";
import { extractImage } from "@/lib/extract";

// The smallest valid PNG: one white pixel.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=", "base64");

it("gives up instead of waiting for ever when the language files cannot be loaded", async () => {
  process.env.TESSERACT_LANG_PATH = "/no/such/folder";
  await expect(extractImage(PNG)).rejects.toThrow(/ocr-/);
  // Not tried again at once: the next picture gets its answer straight away.
  const start = Date.now();
  await expect(extractImage(PNG)).rejects.toThrow("ocr-unavailable");
  expect(Date.now() - start).toBeLessThan(200);
}, 20_000);
