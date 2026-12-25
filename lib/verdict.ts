/** Does the seller's "you agreed" claim fit the chat? Rules only, from what the reply answered. */
import type { Bi } from "./types";

export interface Verdict {
  tone: "risk" | "warn";
  word: Bi;
  why: Bi;
}

export function claimVerdict(chatContext: string | undefined): Verdict {
  if (chatContext === "address_confirmation")
    return {
      tone: "risk",
      word: { en: "Does not match", bn: "মিলছে না" },
      why: {
        en: "Your reply confirmed an address. This chat does not show you agreeing to a different item.",
        bn: "আপনার উত্তরটি ছিল ঠিকানা নিশ্চিত করার। এই চ্যাটে অন্য পণ্যে রাজি হওয়ার প্রমাণ নেই।",
      },
    };
  if (chatContext === "substitution_approval")
    return {
      tone: "warn",
      word: { en: "Matches", bn: "মিলছে" },
      why: {
        en: "Your reply came right after an offer of a different item, so the seller may be right. Do not write that you never agreed. Ask what exactly was offered.",
        bn: "অন্য পণ্যের প্রস্তাবের ঠিক পরেই আপনি উত্তর দিয়েছেন, তাই বিক্রেতার কথা ঠিক হতে পারে। “কখনো রাজি হইনি” লিখবেন না। ঠিক কী প্রস্তাব ছিল, জানতে চান।",
      },
    };
  return {
    tone: "warn",
    word: { en: "Not clear", bn: "পরিষ্কার নয়" },
    why: {
      en: "We cannot see what your reply answered. Add the full chat first.",
      bn: "আপনার উত্তরটি কীসের জবাবে, তা বোঝা যাচ্ছে না। আগে পুরো চ্যাট দিন।",
    },
  };
}
