"use client";

import { BusySpinner } from "@/components/busy-overlay";
import { ClaimCheck } from "@/components/desk/claim-check";
import { FallingStamp } from "@/components/desk/falling-stamp";
import { ItemPicture } from "@/components/desk/understanding";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/context";
import { caseChat, sameItem } from "@/lib/rules";
import type { CaseView, Fact } from "@/lib/types";

/** The reason for the advice, shown with the buyer's own proof. */
export function Why({ c, onSwap, swapping }: { c: CaseView; /** samples only */ onSwap?: () => void; swapping: boolean }) {
  const { T } = useI18n();
  const fact = (k: Fact["key"]) => c.facts.find((f) => f.key === k && f.value);
  const chat = caseChat(c);
  const ordered = fact("item_ordered"), received = fact("item_received");
  const context = fact("chat_context")?.value;
  return (
    <section aria-labelledby="why">
      <h2 id="why" className="text-2xl">{T("Why?", "কেন?")}</h2>
      {ordered && received && (
        <div className="mt-4 max-w-xl">
          <div className="grid grid-cols-2 gap-3 sm:gap-5">
            <ItemPicture name={T("You ordered", "চেয়েছিলেন")} f={ordered} other={received.value} c={c} />
            <ItemPicture name={T("What arrived", "এসেছে")} f={received} other={ordered.value} c={c} wrong />
          </div>
          {!sameItem(ordered.value, received.value) && <FallingStamp word={T("Not the same item", "এক জিনিস নয়")} tone="risk" delay={0.3} className="mt-3" />}
        </div>
      )}
      {!!chat?.turns.length && (
        <div className="mt-8 border-t border-border pt-6">
          <ClaimCheck key={context} claim={fact("rejection_reason")?.value} context={context} reading={chat}>
            {onSwap && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-foreground/25 px-4 py-3">
                <p className="min-w-0 flex-1 basis-56 text-sm text-muted-foreground">
                  {context === "substitution_approval"
                    ? T("Same “yes”, other question. The advice changed because of it.", "একই “হ্যাঁ”, আলাদা প্রশ্ন। তাই পরামর্শও বদলে গেছে।")
                    : T("What if the seller had asked something else? The advice changes too.", "বিক্রেতা অন্য কথা জিজ্ঞেস করলে কী হতো? পরামর্শও বদলে যাবে।")}
                </p>
                <Button type="button" variant="outline" className="h-11" disabled={swapping} onClick={onSwap}>
                  {swapping && <BusySpinner className="size-4" />}{T("Change the question", "প্রশ্ন বদলে দেখুন")}
                </Button>
              </div>
            )}
          </ClaimCheck>
        </div>
      )}
    </section>
  );
}
