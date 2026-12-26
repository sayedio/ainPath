"use client";

import { useEffect, useRef, useState } from "react";
import type { ScaleScene } from "@/components/home/scale-scene";
import { cn } from "@/lib/utils";

/** The 3D scale behind the hero. It is decoration: without WebGL the hero simply stays dark. */
export function HeroScale({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const wide = window.matchMedia("(min-width: 64rem)");
    let scene: ScaleScene | undefined;
    let gone = false;
    let onScreen = true;

    const play = () => {
      if (!scene) return;
      if (still.matches) {
        scene.stop();
        scene.render(60); // everything has settled by then
      } else if (onScreen && !document.hidden) scene.start();
      else scene.stop();
    };
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      play();
    });

    (async () => {
      const css = getComputedStyle(document.documentElement);
      const serif = `${css.getPropertyValue("--font-display") || "Georgia"}, serif`;
      const sans = `${css.getPropertyValue("--font-ui") || "system-ui"}, sans-serif`;
      // The parcel's label is drawn once, so its fonts have to be there first
      const [{ createScaleScene }] = await Promise.all([
        import("@/components/home/scale-scene"),
        Promise.allSettled([document.fonts.load(`600 66px ${serif}`, "Lite"), document.fonts.load(`600 34px ${sans}`, "Aster")]),
      ]);
      if (gone) return;
      scene = createScaleScene(el, { serif, sans, wide: () => wide.matches });
      seen.observe(el);
      play();
      setShown(true);
    })().catch(() => {});

    still.addEventListener("change", play);
    document.addEventListener("visibilitychange", play);
    return () => {
      gone = true;
      seen.disconnect();
      still.removeEventListener("change", play);
      document.removeEventListener("visibilitychange", play);
      scene?.dispose();
    };
  }, []);

  return <div ref={host} aria-hidden className={cn("transition-opacity duration-1000", shown ? "opacity-100" : "opacity-0", className)} />;
}
