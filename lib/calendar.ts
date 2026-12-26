/** One all-day reminder per deadline, two days ahead and again on the morning of the last day. */
import type { DeadlineClock, Lang } from "./types";

const day = (iso: string, add = 0) => {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + add);
  return d.toISOString().slice(0, 10).replaceAll("-", "");
};
const text = (s: string) => s.replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");

/** Calendar files allow 75 bytes a line, and Bangla letters take three each. */
function fold(line: string): string {
  const enc = new TextEncoder();
  let out = "", size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 73) {
      out += "\r\n ";
      size = 1;
    }
    out += ch;
    size += n;
  }
  return out;
}

export function deadlineCalendar(caseCode: string, clocks: DeadlineClock[], lang: Lang, now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  const events = clocks.filter((c) => c.dueDate).flatMap((c) => [
    "BEGIN:VEVENT",
    `UID:${caseCode}-${c.clockId}@ainpath`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${day(c.dueDate!)}`,
    `DTEND;VALUE=DATE:${day(c.dueDate!, 1)}`,
    `SUMMARY:${text(`${lang === "bn" ? "শেষ দিন" : "Last day"}: ${c.name[lang]}`)}`,
    `DESCRIPTION:${text(c.note[lang])}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:AinPath", "TRIGGER:-P2D", "END:VALARM",
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:AinPath", "TRIGGER:PT9H", "END:VALARM",
    "END:VEVENT",
  ]);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AinPath//Deadlines//BN", ...events, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
