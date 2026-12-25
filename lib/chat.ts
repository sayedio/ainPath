/**
 * Reads a chat into turns and works out which message the buyer's "yes" answered.
 * Pure rules, shared by the pipeline, the complaint draft and the reply screen.
 */
import { usableEvidenceText } from "./text";

export type ChatContext = "address_confirmation" | "substitution_approval" | "unclear" | "none";
export type ChatSide = "buyer" | "seller" | "unknown";
export type ChatTurn = { side: ChatSide; who: string; text: string; time?: string };
export type ChatReading = {
  turns: ChatTurn[];
  context: ChatContext;
  /** the buyer reply that decided the context, and the seller message it answered */
  reply?: number;
  ask?: number;
  /** a chat was given but no message could be tied to the buyer */
  buyerMissing: boolean;
};

const BUYER = /^(buyer|customer|me|you|ক্রেতা|আমি|আপনি)$/iu;
const SELLER = /^(seller|shop|page|admin|বিক্রেতা)$/iu;
const AFFIRMATIVE =
  /^(yes|yess|yeah|yep|ya|ok|okay|okey|sure|done|confirm(?:ed)?|accha|achha|acha|ji|jii|jee|hya|hyan|hea|hae|ha|haa|han|hmm|thik a(?:che|chhe|se|ce)|tik ase|হ্যাঁ|হ্যা|হ্যাঁা|ই্যা|হ্য|হাঁ|হা|জি|জ্বি|জ্বী|জী|ওকে|ঠিক আছে|আচ্ছা|হুম)(?=$|[\s.,!?।])/iu;
const NEGATIVE =
  /(?:^|[\s,.!?।])(?:না|নয়|নাই|নেই|বাতিল)(?=$|[\s,.!?।])|\b(?:no|not|don'?t|dont|never|cancel|na|nah|nai)\b/iu;
const SUBSTITUTE =
  /substitut|instead|out of stock|not in stock|alternative|বিকল্প|স্টকে? (?:নেই|নাই|শেষ)|stock (?:e )?(?:nai|nei|out|ses|shesh)|bodole|bodle|onno (?:model|color|ta)|অন্য (?:মডেল|রঙ|কালার)/iu;
const ADDRESS = /address|ঠিকানা|thikana|location|লোকেশন/iu;
const SELLER_VOICE =
  /confirm (?:the|your|koren|korun)|your (?:order|parcel)|dispatch|courier|আপনার (?:অর্ডার|পার্সেল)|কনফার্ম কর/iu;

export function parseChat(text: string, seller?: string): ChatTurn[] {
  const turns: ChatTurn[] = [];
  for (const raw of usableEvidenceText(text).split(/\r?\n/)) {
    // "[5 Dec 2026] Name: words", or a WhatsApp export: "05/12/2026, 6:02 PM - Name: words"
    const stamp = raw.match(/^\s*(?:\[([^\]]*)\]|(\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}(?:\s?[AP]M)?)\s+-)\s*/iu);
    const time = stamp?.[1] ?? stamp?.[2];
    const line = raw.slice(stamp?.[0].length ?? 0).trim();
    const m = line.match(/^([^:：]{1,60})[:：]\s*(.+)/u);
    if (m && !/^https?$/i.test(m[1])) turns.push({ side: "unknown", who: m[1].trim(), text: m[2].trim(), time });
    else if (line && turns.length) turns[turns.length - 1].text += " " + line;
  }
  const names = [...new Set(turns.map((t) => t.who))];
  const isShop = (n: string) => SELLER.test(n) || (!!seller && n.toLowerCase() === seller.trim().toLowerCase());
  let buyer = names.find((n) => BUYER.test(n));
  let shop = names.find(isShop);
  if (names.length === 2) {
    if (!buyer && !shop) {
      const score = (n: string) => turns.filter((t) => t.who === n && !NEGATIVE.test(t.text.slice(0, 6)) &&
        (SUBSTITUTE.test(t.text) || ADDRESS.test(t.text) || SELLER_VOICE.test(t.text))).length;
      const [a, b] = names.map(score);
      if (a !== b) shop = a > b ? names[0] : names[1];
    }
    if (!buyer && shop) buyer = names.find((n) => n !== shop);
    if (!shop && buyer) shop = names.find((n) => n !== buyer);
  }
  return turns.map((t) => ({
    ...t,
    side: t.who === buyer ? "buyer" : t.who === shop || buyer ? "seller" : "unknown",
  }));
}

export function readChat(text: string, seller?: string): ChatReading {
  const turns = parseChat(text, seller);
  const done = (context: ChatContext, reply?: number, ask?: number): ChatReading =>
    ({ turns, context, reply, ask, buyerMissing: !turns.some((t) => t.side === "buyer") });

  let hit: { context: ChatContext; reply: number; ask: number } | undefined;
  let bare: { reply: number; ask?: number } | undefined;
  let asks: number[] = [];
  for (let i = 0; i < turns.length; i++) {
    const turn = turns[i];
    if (turn.side !== "buyer") {
      asks.push(i);
      continue;
    }
    if (AFFIRMATIVE.test(turn.text)) {
      const sub = asks.findLast((a) => SUBSTITUTE.test(turns[a].text));
      const addr = asks.findLast((a) => ADDRESS.test(turns[a].text));
      const mixed = NEGATIVE.test(turn.text.replace(/no problem/gi, ""));
      // "ok, but I do not want it" is not consent, and one reply to two questions is not clear.
      if (sub !== undefined && (addr !== undefined || mixed)) return done("unclear", i, sub);
      const ask = sub ?? addr;
      if (ask !== undefined) {
        const context: ChatContext = sub !== undefined ? "substitution_approval" : "address_confirmation";
        if (hit && hit.context !== context) return done("unclear", i, ask);
        hit ??= { context, reply: i, ask };
      } else bare ??= { reply: i, ask: asks.at(-1) };
    }
    asks = [];
  }
  if (hit) return done(hit.context, hit.reply, hit.ask);
  return bare ? done("unclear", bare.reply, bare.ask) : done("none");
}

export const classifyChat = (text: string, seller?: string): ChatContext => readChat(text, seller).context;
