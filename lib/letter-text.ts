/** Letter helpers with no server code in them, so the page can use them too. */
import type { CaseRecord, LetterTarget } from "./types";

export function letterTargets(c: Pick<CaseRecord, "channel">): LetterTarget[] {
  return c.channel === "daraz" ? ["platform", "dncrp", "seller"] : ["dncrp", "seller"];
}

/** Without the layout marks, for pasting into a form or a message. */
export const plainLetter = (text: string) => text.replace(/^(## |> )/gm, "");
