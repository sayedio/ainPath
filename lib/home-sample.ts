/**
 * What the home page shows is the app's own work on the made-up Daraz case: the recorded AI reading of
 * the two chat pictures, and the advice, letter and dates the same rules write from them. Nothing here
 * is typed in by hand, so the home page cannot promise something the app does not do.
 */
import type { ChatReading } from "./chat";
import { currentLetter } from "./complaint";
import { draftCase, refreshFacts, swapChat } from "./cases";
import { caseNow, todayIso } from "./engines/deadline";
import { nextAction } from "./next-action";
import { turnLines } from "./reading";
import { buildRoadmap, caseChat, val } from "./rules";
import { hasSavedAi } from "./saved-ai";
import type { Bi, CaseRecord, DeadlineClock, EvidenceLine, Lang } from "./types";

export type HomeQuestion = "address" | "substitution";

export interface HomeChat {
  url: string;
  lines: EvidenceLine[];
  chat: Pick<ChatReading, "turns" | "ask" | "reply">;
  thread: { ask: number; reply: number };
  context: string;
  action: Bi;
}

export interface HomeSample {
  /** the day the AI answers were recorded */
  recorded: string;
  today: string;
  chats: Record<HomeQuestion, HomeChat>;
  letter: string;
  clock: DeadlineClock;
  steps: Bi[];
}

function readChatPicture(c: CaseRecord): { chat: HomeChat; recorded: string } {
  // The buyer says "that is right" on the desk before any advice is given.
  for (const f of c.facts) if (f.value && f.key !== "delivery_date_alt") f.status = "confirmed";
  const ev = c.evidence.find((e) => e.kind === "chat")!;
  const chat = caseChat(c);
  const at = turnLines(ev.lines ?? [], chat?.turns ?? []);
  if (!ev.readBy?.savedAt || chat?.ask === undefined || chat.reply === undefined) throw new Error("no-recorded-reading");
  const { turns, ask, reply } = chat;
  return {
    recorded: ev.readBy.savedAt,
    chat: {
      url: `/samples/${ev.filename}`,
      lines: ev.lines!,
      chat: { turns, ask, reply },
      thread: { ask: at[ask], reply: at[reply] },
      context: val(c, "chat_context"),
      action: nextAction(c, buildRoadmap(c)).title,
    },
  };
}

async function build(lang: Lang): Promise<HomeSample> {
  const { c } = await draftCase({ lang, channel: "daraz", fixture: "daraz", variant: "address" });
  const address = readChatPicture(c);
  const road = buildRoadmap(c);
  const letter = currentLetter(c, lang, "platform");
  await swapChat(c, "substitution");
  await refreshFacts(c);
  return {
    recorded: address.recorded,
    today: todayIso(caseNow(c)),
    chats: { address: address.chat, substitution: readChatPicture(c).chat },
    letter,
    clock: road.clocks!.find((x) => x.clockId === "DARAZ_RETURN_14D")!,
    steps: road.steps.map((s) => s.title),
  };
}

let ready: Promise<Record<Lang, HomeSample> | null> | undefined;

/** Built once per server. Without the recorded answers the page leaves this part out. */
export function homeSample() {
  if (!hasSavedAi()) return Promise.resolve(null);
  return (ready ??= Promise.all([build("bn"), build("en")])
    .then(([bn, en]) => ({ bn, en }))
    .catch(() => { ready = undefined; return null; }));
}
