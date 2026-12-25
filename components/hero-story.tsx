"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, FileText, MessageCircle, Navigation, RotateCcw } from "lucide-react";
import { Stamp } from "@/components/stamp";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

const LAST = 3;
const STEP_MS = 2100;
const ease = [0.22, 1, 0.36, 1] as const;

function Phone({ color, x, className }: { color: string; x: number; className?: string }) {
  return (
    <g transform={`translate(${x} 0)`} className={className}>
      <rect width="62" height="118" rx="12" fill={color} stroke="var(--foreground)" strokeOpacity="0.35" strokeWidth="1.5" />
      <rect x="8" y="9" width="24" height="30" rx="8" fill="var(--background)" fillOpacity="0.35" />
      <circle cx="16" cy="18" r="4.5" fill="var(--background)" />
      <circle cx="16" cy="31" r="4.5" fill="var(--background)" />
    </g>
  );
}

/** Scene 1: the parcel opens and the wrong phone comes out. */
function Parcel() {
  const { T } = useI18n();
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden>
      <g transform="translate(28 34)">
        <text x="31" y="-10" textAnchor="middle" className="fill-muted-foreground text-[15px]">{T("Ordered", "চেয়েছি")}</text>
        <g opacity="0.85"><Phone color="oklch(0.27 0.01 255)" x={0} /></g>
      </g>
      <motion.g initial={{ y: 96, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.75, duration: 0.6, ease }}>
        <g transform="translate(216 34)">
          <text x="31" y="-10" textAnchor="middle" className="fill-foreground text-[15px] font-medium">{T("Received", "পেয়েছি")}</text>
          <Phone color="oklch(0.62 0.12 245)" x={0} />
        </g>
      </motion.g>
      <g transform="translate(140 158)">
        <motion.path d="M0 0 L107 0 L84 -34 L-26 -34 Z" fill="oklch(0.66 0.07 70)" stroke="oklch(0.5 0.06 65)" style={{ originX: 0.5, originY: 1 }} initial={{ scaleY: 0.02 }} animate={{ scaleY: 1 }} transition={{ delay: 0.35, duration: 0.4, ease }} />
        <motion.path d="M107 0 L214 0 L240 -34 L130 -34 Z" fill="oklch(0.7 0.07 72)" stroke="oklch(0.5 0.06 65)" style={{ originX: 0.5, originY: 1 }} initial={{ scaleY: 0.02 }} animate={{ scaleY: 1 }} transition={{ delay: 0.35, duration: 0.4, ease }} />
        <rect width="214" height="116" rx="4" fill="oklch(0.74 0.07 74)" />
        <rect x="94" width="26" height="116" fill="oklch(0.67 0.07 72)" />
        <rect x="16" y="66" width="62" height="34" rx="3" fill="oklch(0.96 0.01 85)" />
        <path d="M23 75h36M23 83h46M23 91h26" stroke="oklch(0.45 0.02 255)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

const shot = "rounded-lg border border-border bg-card p-3";

/** Scene 2: the story and two screenshots arrive. */
function Telling() {
  const { T } = useI18n();
  return (
    <div className="relative h-full">
      <motion.p initial={{ opacity: 0, x: 32 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, ease }} className="absolute top-[6%] right-0 max-w-[72%] rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-base font-medium text-primary-foreground">
        {T("Ordered black, got blue.", "কালো চেয়েছি, নীল এসেছে।")}
      </motion.p>
      {[
        { at: "left-[4%] top-[40%]", label: T("Order page", "অর্ডারের ছবি"), r: -4, d: 0.5 },
        { at: "right-[6%] top-[46%]", label: T("Chat", "চ্যাটের ছবি"), r: 3, d: 0.8 },
      ].map((s, i) => (
        <motion.div key={s.label} initial={{ opacity: 0, y: 60, rotate: 0 }} animate={{ opacity: 1, y: 0, rotate: s.r }} transition={{ delay: s.d, duration: 0.5, ease }} className={cn("absolute w-[42%]", shot, s.at)}>
          <div className="space-y-2" aria-hidden>
            {i === 0 ? (
              <><div className="h-12 rounded bg-muted" /><div className="h-2 w-4/5 rounded bg-muted-foreground/40" /><div className="h-2 w-1/2 rounded bg-muted-foreground/25" /></>
            ) : (
              <><div className="h-4 w-4/5 rounded-md bg-muted" /><div className="ml-auto h-4 w-1/3 rounded-md bg-primary/50" /><div className="h-4 w-3/5 rounded-md bg-muted" /></>
            )}
          </div>
          <p className="mt-3 text-sm">{s.label}</p>
        </motion.div>
      ))}
    </div>
  );
}

/** Scene 3: each piece of proof gets its place. */
function Sorting() {
  const { T } = useI18n();
  const rows: [string, boolean][] = [
    [T("Order page", "অর্ডারের ছবি"), true],
    [T("Chat", "চ্যাটের ছবি"), true],
    [T("Payment proof", "টাকা দেওয়ার প্রমাণ"), false],
  ];
  return (
    <ul className="flex h-full flex-col justify-center gap-3">
      {rows.map(([label, have], i) => (
        <motion.li key={label} initial={{ opacity: 0, x: i % 2 ? 48 : -48, rotate: i % 2 ? 3 : -4 }} animate={{ opacity: 1, x: 0, rotate: 0 }} transition={{ delay: 0.1 + i * 0.22, duration: 0.45, ease }} className={cn("flex items-center gap-3 rounded-lg border px-4 py-3.5", have ? "border-border bg-card" : "border-dashed border-muted-foreground/50")}>
          <motion.span initial={{ scale: have ? 0 : 1 }} animate={{ scale: 1 }} transition={{ delay: 0.5 + i * 0.22, duration: 0.25 }} className={cn("flex size-7 items-center justify-center rounded-full", have ? "bg-primary text-primary-foreground" : "border border-dashed border-muted-foreground")}>
            {have && <Check aria-hidden className="size-4" strokeWidth={3} />}
          </motion.span>
          <span className="flex-1 text-base">{label}</span>
          <span className="text-sm text-muted-foreground">{have ? T("Have it", "আছে") : T("Needed", "লাগবে")}</span>
        </motion.li>
      ))}
    </ul>
  );
}

/** Scene 4: what the buyer leaves with. The animation rests here. */
function Result({ still }: { still: boolean }) {
  const { T } = useI18n();
  const rise = (i: number) => ({ initial: still ? false : { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.18, duration: 0.4, ease } }) as const;
  return (
    <div className="flex h-full flex-col justify-center gap-3">
      <motion.div {...rise(0)} className="rounded-xl bg-primary p-4 text-primary-foreground">
        <p className="flex items-center gap-2 text-sm font-medium"><Navigation aria-hidden className="size-4" />{T("Do this now", "এখন এটা করুন")}</p>
        <p className="mt-1.5 font-serif text-xl leading-snug">{T("Ask Daraz to look again", "দারাজকে আবার দেখতে বলুন")}</p>
      </motion.div>
      {[
        { icon: MessageCircle, t: T("Message to the seller", "বিক্রেতাকে বার্তা"), d: T("Ready to copy", "কপি করে পাঠান") },
        { icon: FileText, t: T("Complaint letter", "অভিযোগের চিঠি"), d: T("Written for you", "লিখে দেওয়া আছে") },
      ].map((r, i) => (
        <motion.div key={r.t} {...rise(i + 1)} className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3.5">
          <r.icon aria-hidden className="size-5 shrink-0 text-primary" />
          <span className="flex-1 text-base font-medium">{r.t}</span>
          <span className="text-sm text-muted-foreground">{r.d}</span>
        </motion.div>
      ))}
    </div>
  );
}

/** The product in four short scenes, about eight seconds, then it rests on the result. */
export function HeroStory() {
  const { T } = useI18n();
  const reduce = !!useReducedMotion();
  const [at, setAt] = useState(0);
  const scene = reduce ? LAST : at;

  useEffect(() => {
    if (reduce || at >= LAST) return;
    const timer = setTimeout(() => setAt(at + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [at, reduce]);

  const captions = [
    T("The wrong phone arrived", "ভুল ফোন এসেছে"),
    T("You tell us and add screenshots", "ঘটনা বললেন, ছবি দিলেন"),
    T("AinPath sorts your proof", "আইনপথ প্রমাণ গুছিয়ে দিল"),
    T("Now you know what to do", "এখন জানেন কী করবেন"),
  ];

  return (
    <figure className="w-full max-w-[27rem] lg:justify-self-end" aria-label={T("Example: a wrong phone arrives, you tell AinPath and add screenshots, and get the next step, a message to the seller and a complaint letter.", "উদাহরণ: ভুল ফোন এল, আপনি ঘটনা বললেন ও ছবি দিলেন, পেলেন পরের ধাপ, বিক্রেতাকে বার্তা আর অভিযোগের চিঠি।")}>
      <div className="relative h-[17.5rem] sm:h-[20rem]" aria-hidden>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={scene} className="absolute inset-0" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.22 }}>
            {scene === 0 ? <Parcel /> : scene === 1 ? <Telling /> : scene === 2 ? <Sorting /> : <Result still={reduce} />}
          </motion.div>
        </AnimatePresence>
      </div>
      <figcaption className="mt-5 flex min-h-11 items-center justify-between gap-3">
        <span className="flex items-center gap-3">
          <Stamp className="shrink-0">{T("Example", "উদাহরণ")}</Stamp>
          <span className="text-base font-medium">{captions[scene]}</span>
        </span>
        {!reduce && (
          <button type="button" onClick={() => setAt(0)} className={cn("inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-sm text-muted-foreground transition-opacity hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none", at < LAST && "invisible")}>
            <RotateCcw aria-hidden className="size-4" />{T("Replay", "আবার দেখুন")}
          </button>
        )}
      </figcaption>
      <div className="mt-2 flex gap-1.5" aria-hidden>
        {captions.map((_, i) => (
          <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
            <span className={cn("block h-full origin-left bg-primary transition-transform duration-300", i <= scene ? "scale-x-100" : "scale-x-0")} />
          </span>
        ))}
      </div>
    </figure>
  );
}
