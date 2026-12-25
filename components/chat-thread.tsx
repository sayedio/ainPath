"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { ChatReading } from "@/lib/chat";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

/** The chat, with a line from the seller's question to the buyer's reply that answered it. */
export function ChatThread({ reading, tight }: { reading: Pick<ChatReading, "turns" | "ask" | "reply">; /** only the question and the reply */ tight?: boolean }) {
  const { T } = useI18n();
  const still = useReducedMotion();
  const [all, setAll] = useState(false);
  const { turns, ask, reply } = reading;
  const around = tight && ask !== undefined ? 0 : 1;
  const keep = (i: number) => all || reply === undefined || (i >= (ask ?? reply) - around && i <= reply + around);
  const hidden = turns.some((_, i) => !keep(i));

  return (
    <div>
      <ol className="grid gap-3">
        {turns.map((turn, i) => {
          if (!keep(i)) return null;
          const mine = turn.side === "buyer";
          const linked = i === ask || i === reply;
          const between = ask !== undefined && reply !== undefined && i >= ask && i < reply;
          return (
            <li key={`${i}-${turn.text}`} className={cn("flex flex-col", mine ? "items-end" : "items-start")}>
              <span className={cn("mb-1 text-sm text-muted-foreground", i === reply && ask !== undefined && "mr-8")}>
                {mine ? T("You", "আপনি") : turn.who === "Seller" ? T("Seller", "বিক্রেতা") : turn.who}
                {turn.time ? ` · ${turn.time}` : ""}
              </span>
              <span
                className={cn(
                  "max-w-[85%] rounded-xl border px-3.5 py-2 text-sm leading-relaxed break-words",
                  mine ? "rounded-br-sm border-primary/40 bg-primary/12" : "rounded-bl-sm border-border bg-muted",
                  mine && linked && "bg-primary text-base font-semibold text-primary-foreground"
                )}
              >
                {linked && !mine ? <span className="mark box-decoration-clone">{turn.text}</span> : turn.text}
              </span>
              {between && (
                <motion.span
                  aria-hidden
                  className="relative -mb-5 block h-8 w-full"
                  initial={still ? false : { clipPath: "inset(0 100% 0 0)" }}
                  animate={{ clipPath: "inset(0 0% 0 0)" }}
                  transition={{ duration: 0.45, ease: "easeInOut" }}
                >
                  <span className="absolute top-1 right-4 left-5 h-3 rounded-bl-md border-b-2 border-l-2 border-primary" />
                  <span className="absolute top-3.5 right-4 h-[1.125rem] w-0 border-r-2 border-primary" />
                </motion.span>
              )}
            </li>
          );
        })}
      </ol>
      {(hidden || all) && reply !== undefined && (
        <button
          type="button"
          className="mt-2 min-h-10 rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          onClick={() => setAll(!all)}
        >
          {all ? T("Show only this part", "শুধু এই অংশ দেখান") : T("Show the whole chat", "পুরো চ্যাট দেখান")}
        </button>
      )}
    </div>
  );
}
