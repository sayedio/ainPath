"use client";

import { useEffect, useState } from "react";
import { fitRows, NO_FIT, type Box, type Fit } from "@/lib/fit-boxes";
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
      const h = 460, w = Math.max(1, Math.round((img.naturalWidth / img.naturalHeight) * h));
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

/** How to move this picture's boxes so that they sit on the text. */
export function useFit(url: string | undefined, lines: EvidenceLine[] | undefined): Fit {
  const boxes = (lines ?? []).filter((l) => l.box && l.role !== "item").map((l) => l.box as Box);
  const key = url && boxes.length >= 3 ? `${url}|${boxes.length}` : "";
  const [fits, setFits] = useState<Record<string, Fit>>({});
  const [last, setLast] = useState<{ url?: string; fit: Fit }>({ fit: NO_FIT });
  useEffect(() => {
    if (!key || !url) return;
    let live = true;
    void greyOf(url).then((g) => {
      if (!live || !g) return;
      const fit = fitRows(g.data, g.w, g.h, boxes);
      setFits((f) => ({ ...f, [key]: fit }));
      setLast({ url, fit });
    });
    return () => { live = false; };
    // The boxes are named by the key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, url]);
  return fits[key] ?? (last.url === url ? last.fit : NO_FIT);
}
