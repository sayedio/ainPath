"use client";

import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { useBoxes } from "@/hooks/use-boxes";
import type { Box } from "@/lib/fit-boxes";
import { useI18n } from "@/lib/i18n/context";
import type { EvidenceLine } from "@/lib/types";
import { cn } from "@/lib/utils";

const pct = (n: number) => `${n * 100}%`;
/** The model draws text boxes a little thin: give each at least the height of one line. */
const cover = ([x1, y1, x2, y2]: Box): Box => {
  const pad = Math.max(0.003, (0.024 - (y2 - y1)) / 2);
  return [x1, y1 - pad, x2, y2 + pad];
};
const pictured = (l: EvidenceLine) => l.role === "item" && !!l.box && l.box[3] - l.box[1] > 0.08;

/**
 * The buyer's own picture with the AI's reading drawn on it. Each line is swept with a marker pen as it is
 * read. Afterwards the green thread ties the seller's question to the buyer's "yes".
 */
export function PictureStage({ url, alt, lines, reading, marks, thread, later, className }: {
  url: string;
  alt: string;
  lines: EvidenceLine[];
  reading?: boolean;
  /** lines to point at */
  marks?: number[];
  /** from the question to the reply that answered it */
  thread?: { ask: number; reply: number } | null;
  /** still far down the page: do not fetch the picture yet */
  later?: boolean;
  className?: string;
}) {
  const { T } = useI18n();
  const still = useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const placed = useBoxes(later ? undefined : url, lines);
  const boxes = lines.map((l, i) => (!placed[i] ? null : l.role === "item" ? (pictured(l) ? placed[i] : null) : cover(placed[i])));

  // The view follows the pen, and later the line somebody asks about.
  const at = reading ? lines.length - 1 : marks?.length ? marks[0] : thread ? thread.ask : -1;
  const target = boxes[at] ?? null;
  const middle = target ? (thread && !marks?.length && !reading ? (target[1] + (boxes[thread.reply]?.[3] ?? target[3])) / 2 : (target[1] + target[3]) / 2) : null;
  useEffect(() => {
    const el = frame.current, page = sheet.current;
    if (!el || !page || middle === null) return;
    el.scrollTo({ top: middle * page.clientHeight - el.clientHeight / 2, behavior: still ? "auto" : "smooth" });
  }, [middle, still, url]);

  const ask = thread && !reading ? boxes[thread.ask] : null;
  const reply = thread && !reading ? boxes[thread.reply] : null;
  const pen = boxes.findLast((b) => b);

  return (
    <div ref={frame} className={cn("no-scrollbar relative overflow-y-auto overscroll-contain rounded-xl border border-border shadow-[0_20px_40px_-26px_rgb(0_0_0/0.5)] bg-muted/50", className)}>
      <div ref={sheet} className="relative mx-auto w-full max-w-[25rem]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={alt} loading={later ? "lazy" : undefined} className="block w-full select-none" draggable={false} />

        {boxes.map((b, i) => b && (
          <motion.span
            key={i}
            aria-hidden
            className={cn(
              "absolute rounded-[3px] transition-[background-color,box-shadow,opacity] duration-300",
              marks?.includes(i)
                ? "z-10 bg-reader/25 shadow-[0_0_0_2px_var(--reader)]"
                : i === thread?.ask || i === thread?.reply
                  ? "bg-reader/20"
                  : reading ? "bg-reader/20" : "bg-reader/10",
              lines[i].role === "item" && !marks?.includes(i) && "bg-transparent shadow-[0_0_0_1.5px_var(--reader)]",
            )}
            style={{ left: pct(Math.max(0, b[0] - 0.006)), top: pct(b[1]), width: pct(b[2] - b[0] + 0.012), height: pct(b[3] - b[1]) }}
            initial={still || !reading ? false : { clipPath: "inset(0 100% 0 0)" }}
            animate={{ clipPath: "inset(-4px -4px -4px -4px)" }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          />
        ))}

        {reading && (
          <motion.span
            aria-hidden
            className="absolute inset-x-0 h-0.5 bg-reader"
            initial={{ top: "0%" }}
            animate={{ top: pct(pen ? pen[3] : 0.02) }}
            transition={{ duration: still ? 0 : 0.2, ease: "easeOut" }}
          />
        )}

        {ask && reply && (
          <>
            <svg aria-hidden className="absolute inset-0 z-10 size-full overflow-visible" fill="none" stroke="var(--reader)" strokeWidth="3" strokeLinecap="round">
              <motion.line
                x1={pct(ask[0] + 0.05)} x2={pct(ask[0] + 0.05)} y1={pct(ask[3])} y2={pct((reply[1] + reply[3]) / 2)}
                initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.28, ease: "easeIn" }}
              />
              <motion.line
                x1={pct(ask[0] + 0.05)} x2={pct(reply[0] - 0.02)} y1={pct((reply[1] + reply[3]) / 2)} y2={pct((reply[1] + reply[3]) / 2)}
                initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.36, delay: still ? 0 : 0.28, ease: "easeOut" }}
              />
              <motion.circle cx={pct(reply[0] - 0.015)} cy={pct((reply[1] + reply[3]) / 2)} r="5" fill="var(--reader)" stroke="none"
                initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: still ? 0 : 0.6, duration: 0.15 }} />
            </svg>
            <Tag style={{ left: pct(ask[0]), top: pct(ask[1]) }} delay={still ? 0 : 0.05}>{T("Their question", "ওদের প্রশ্ন")}</Tag>
            <Tag style={{ right: pct(1 - reply[2]), top: pct(reply[1]) }} delay={still ? 0 : 0.65}>{T("Your answer", "আপনার উত্তর")}</Tag>
          </>
        )}
      </div>
    </div>
  );
}

function Tag({ children, style, delay }: { children: React.ReactNode; style: React.CSSProperties; delay: number }) {
  return (
    <motion.span
      className="absolute z-20 -translate-y-full rounded-t-[3px] bg-reader px-1.5 text-[0.8125rem] leading-5 font-medium text-white"
      style={style}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18, delay }}
    >
      {children}
    </motion.span>
  );
}

/** A piece cut out of the buyer's own picture, such as the product itself. */
export function Cutout({ url, size, line, label, contain, className }: {
  url: string;
  size?: { w: number; h: number };
  line: EvidenceLine | undefined;
  label: string;
  /** as large as fits in a parent of fixed size (the parent needs `[container-type:size]`) */
  contain?: boolean;
  className?: string;
}) {
  if (!line?.box || !size) return null;
  const [a, b, c, d] = line.box;
  const pad = 0.004;
  const x1 = Math.max(0, a - pad), y1 = Math.max(0, b - pad), x2 = Math.min(1, c + pad), y2 = Math.min(1, d + pad);
  const w = x2 - x1, h = y2 - y1;
  return (
    <span
      role="img"
      aria-label={label}
      className={cn("block max-w-full rounded-md border border-border bg-white bg-no-repeat", className)}
      style={{
        aspectRatio: `${w * size.w} / ${h * size.h}`,
        ...(contain ? { width: `min(100cqw, calc(100cqh * ${((w * size.w) / (h * size.h)).toFixed(4)}))` } : {}),
        backgroundImage: `url("${url}")`,
        backgroundSize: `${100 / w}% ${100 / h}%`,
        backgroundPosition: `${w < 1 ? (x1 / (1 - w)) * 100 : 0}% ${h < 1 ? (y1 / (1 - h)) * 100 : 0}%`,
      }}
    />
  );
}
