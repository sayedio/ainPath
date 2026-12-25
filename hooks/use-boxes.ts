"use client";

import { useEffect, useMemo, useState } from "react";
import { placeBoxes, type Box } from "@/lib/fit-boxes";
import type { EvidenceLine } from "@/lib/types";

type Grey = { data: Uint8Array; w: number; h: number };
const greys = new Map<string, Promise<Grey | null>>();

/** The picture in small and grey, once per picture. */
function greyOf(url: string): Promise<Grey | null> {
  const known = greys.get(url);
  if (known) return known;
  const made = (async () => {
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const h = 640, w = Math.max(1, Math.round((img.naturalWidth / img.naturalHeight) * h));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const pen = canvas.getContext("2d", { willReadFrequently: true });
      if (!pen) return null;
      pen.drawImage(img, 0, 0, w, h);
      const { data } = pen.getImageData(0, 0, w, h);
      const grey = new Uint8Array(w * h);
      for (let i = 0; i < grey.length; i++) grey[i] = (data[i * 4] * 3 + data[i * 4 + 1] * 6 + data[i * 4 + 2]) / 10;
      return { data: grey, w, h };
    } catch {
      return null;
    }
  })();
  greys.set(url, made);
  if (greys.size > 16) greys.delete(greys.keys().next().value!);
  return made;
}

/** Where to draw each line's mark: the AI's box, set exactly on the text in the picture. */
export function useBoxes(url: string | undefined, lines: EvidenceLine[]): (Box | null)[] {
  const [seen, setSeen] = useState<{ url: string; grey: Grey } | null>(null);
  useEffect(() => {
    if (!url) return;
    let live = true;
    void greyOf(url).then((grey) => { if (live && grey) setSeen({ url, grey }); });
    return () => { live = false; };
  }, [url]);
  const grey = seen?.url === url ? seen?.grey : undefined;
  return useMemo(() => {
    const text = lines.filter((l) => l.box && l.role !== "item");
    const placed = grey ? placeBoxes(grey.data, grey.w, grey.h, text.map((l) => l.box as Box)) : text.map((l) => l.box as Box);
    return lines.map((l) => (!l.box ? null : l.role === "item" ? (l.box as Box) : placed[text.indexOf(l)]));
  }, [lines, grey]);
}
