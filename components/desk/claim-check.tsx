"use client";

import { FallingStamp } from "@/components/desk/falling-stamp";
import { ChatThread } from "@/components/chat-thread";
import type { ChatReading } from "@/lib/chat";
import { useI18n } from "@/lib/i18n/context";
import { VALUE_LABEL } from "@/lib/labels";
import { claimVerdict } from "@/lib/verdict";

/** "You agreed", says the seller. Does the chat show it? The claim, the lines that decide, the result. */
export function ClaimCheck({ claim, context, reading, onShow, children }: {
  /** the reason they gave, or nothing when only the chat is known */
  claim?: string;
  context: string | undefined;
  reading: Pick<ChatReading, "turns" | "ask" | "reply"> | null;
  /** shows the chat picture */
  onShow?: () => void;
  children?: React.ReactNode;
}) {
  const { T, bi } = useI18n();
  const known = reading?.reply !== undefined;
  const verdict = claimVerdict(context);
  return (
    <div>
      <div className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-start sm:gap-6">
        <div>
          <p className="text-sm text-muted-foreground">{claim ? T("They say", "ওরা বলছে") : T("The seller may say", "বিক্রেতা বলতে পারে")}</p>
          <p className="mt-1 font-serif text-lg leading-snug">
            “{claim && claim !== "substitute_approved" && VALUE_LABEL[claim] ? bi(VALUE_LABEL[claim]) : T("The customer agreed to take another item", "ক্রেতা অন্য পণ্য নিতে রাজি ছিলেন")}”
          </p>
        </div>
        {known && <FallingStamp word={bi(verdict.word)} tone={verdict.tone} delay={0.75} className="justify-self-start sm:mt-1" />}
      </div>
      {reading?.turns.length ? (
        <div className="mt-5 border-t border-border pt-4">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <p className="text-sm text-muted-foreground">{T("Your chat says", "আপনার চ্যাটে আছে")}</p>
            {onShow && (
              <button type="button" onClick={onShow} className="min-h-9 rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                {T("Show it on the picture", "ছবিতে দেখান")}
              </button>
            )}
          </div>
          <ChatThread key={reading.turns.map((t) => t.text).join("|")} reading={reading} tight />
        </div>
      ) : null}
      {known && <p className="mt-4 leading-relaxed">{bi(verdict.why)}</p>}
      {children}
    </div>
  );
}
