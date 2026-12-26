"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useReducedMotion } from "motion/react";
import { useTheme } from "next-themes";
import type { ScalesScene } from "@/components/home/scales-scene";
import { cn } from "@/lib/utils";

/** The moving balance behind the first words. Where 3D cannot run, the still photo takes its place. */
export function HeroScales() {
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme !== "light";
  const still = !!useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ScalesScene | null>(null);
  const isDark = useRef(dark);
  const [state, setState] = useState<"loading" | "ready" | "photo">("loading");

  useEffect(() => {
    isDark.current = dark;
    scene.current?.setDark(dark);
  }, [dark]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let gone = false, inView = true;
    const update = () => scene.current?.setRunning(inView && !document.hidden);
    const watcher = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; update(); });
    // The browser can take the graphics chip away. The page then carries on with the photo.
    const lost = () => { scene.current?.setRunning(false); setState("photo"); };
    import("@/components/home/scales-scene")
      .then(({ createScales }) => {
        if (gone) return;
        scene.current = createScales(el, { dark: isDark.current, still, font: getComputedStyle(document.body).fontFamily, onReady: () => setState("ready") });
        watcher.observe(el);
        document.addEventListener("visibilitychange", update);
        el.addEventListener("webglcontextlost", lost);
        update();
      })
      .catch(() => { if (!gone) setState("photo"); });
    return () => {
      gone = true;
      watcher.disconnect();
      document.removeEventListener("visibilitychange", update);
      el.removeEventListener("webglcontextlost", lost);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [still]);

  return (
    <div className="absolute inset-x-0 top-0 h-[44svh] lg:h-full" aria-hidden>
      {state === "photo"
        ? (
          <>
            <Image src="/hero-scales.jpg" alt="" fill priority sizes="100vw" unoptimized className="object-cover object-[78%_42%] sm:object-[70%_40%]" />
            {/* The photo is bright where the words are. The 3D scene is not. */}
            <div className="absolute inset-0 bg-[linear-gradient(100deg,var(--background)_15%,color-mix(in_srgb,var(--background)_75%,transparent)_45%,transparent_70%)] max-lg:hidden" />
          </>
        )
        : <canvas ref={canvas} className={cn("absolute inset-0 size-full transition-opacity duration-700", state === "ready" ? "opacity-100" : "opacity-0")} />}
    </div>
  );
}
