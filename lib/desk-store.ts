"use client";

/**
 * The pictures being read right now. It lives outside React, so a picture dropped on the start page is
 * still being read when the case page opens. One picture at a time: the buyer can follow it, and the
 * free AI plan allows about three a minute.
 */
import { useSyncExternalStore } from "react";
import { rememberCase } from "@/hooks/use-case";
import { readPicture, runIntake } from "./client";
import { forReading } from "./image-compress";
import type { CaseView, EvidenceKind, EvidenceLine } from "./types";

export interface Shot {
  key: string;
  name: string;
  image: boolean;
  url?: string;
  state: "waiting" | "reading" | "cooling" | "done" | "error";
  kind?: EvidenceKind;
  /** lines read so far; the finished list is on the evidence itself */
  lines: EvidenceLine[];
  /** the AI plan is full for a moment: when the next try starts */
  until?: number;
  evidenceId?: string;
  error?: string;
  /** the AI's daily limit was reached, so this picture was read the plain way */
  plain?: boolean;
}

interface Desk {
  caseId: string | null;
  shots: Shot[];
  /** the picture on the table */
  view: string | null;
  /** the language model is putting the story and the pictures together */
  thinking: boolean;
  /** a sample: recorded readings are shown again at reading pace */
  replay: boolean;
}

const EMPTY: Desk = { caseId: null, shots: [], view: null, thinking: false, replay: false };
let desk = EMPTY;
const listeners = new Set<() => void>();
/** Work that belongs to the shots but is not shown. */
const files = new Map<string, File>();
const script = new Map<string, EvidenceLine[]>();
let running = false;
let hurry = false;
let story = false;

function set(next: Partial<Desk>) {
  desk = { ...desk, ...next };
  listeners.forEach((l) => l());
}
const patch = (key: string, next: Partial<Shot>) => set({ shots: desk.shots.map((s) => (s.key === key ? { ...s, ...next } : s)) });
const there = (key: string) => desk.shots.some((s) => s.key === key);
const calm = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms: number) => new Promise<void>((done) => {
  if (hurry || ms <= 0) return done();
  const end = Date.now() + ms;
  const timer = setInterval(() => {
    if (!hurry && Date.now() < end) return;
    clearInterval(timer);
    done();
  }, 40);
});

export const useDesk = () => useSyncExternalStore(
  (l) => { listeners.add(l); return () => listeners.delete(l); },
  () => desk,
  () => EMPTY,
);

function clear() {
  for (const s of desk.shots) if (s.url?.startsWith("blob:")) URL.revokeObjectURL(s.url);
  files.clear();
  script.clear();
}

/** Called when a case page opens. Pictures picked before the case existed are kept for it. */
export function openDesk(caseId: string) {
  if (desk.caseId === caseId) return void pump();
  if (desk.caseId) {
    clear();
    set({ ...EMPTY, caseId });
  } else set({ caseId });
  void pump();
}

/** Puts everything away. onlyLoose: pictures that already belong to a case stay. */
export function closeDesk(onlyLoose = false) {
  if (onlyLoose && desk.caseId) return;
  clear();
  hurry = true;
  set(EMPTY);
}

export function addFiles(list: Iterable<File>) {
  const added: Shot[] = [];
  for (const file of list) {
    const key = crypto.randomUUID();
    const image = file.type.startsWith("image/");
    files.set(key, file);
    added.push({ key, name: file.name, image, url: image ? URL.createObjectURL(file) : undefined, state: "waiting", lines: [] });
  }
  if (!added.length) return;
  set({ shots: [...desk.shots, ...added], view: desk.shots.some((s) => s.state === "reading") ? desk.view : added[0].key });
  void pump();
}

/** The story changed: put it together with the pictures once nothing is being read. */
export function storyChanged() {
  story = true;
  void pump();
}

export function showShot(key: string) {
  set({ view: key });
}

export function dropShot(key: string) {
  const shot = desk.shots.find((s) => s.key === key);
  if (shot?.url?.startsWith("blob:")) URL.revokeObjectURL(shot.url);
  files.delete(key);
  set({ shots: desk.shots.filter((s) => s.key !== key), view: desk.view === key ? null : desk.view });
}

export function retryShot(key: string) {
  patch(key, { state: "waiting", error: undefined, plain: undefined, lines: [] });
  void pump();
}

/** Reads a kept picture again, now with AI. */
export function readAgain(evidenceId: string, name: string, url: string) {
  const key = desk.shots.find((s) => s.evidenceId === evidenceId)?.key ?? evidenceId;
  const shot: Shot = { key, name, image: true, url, state: "waiting", lines: [], evidenceId };
  set({ shots: there(key) ? desk.shots.map((s) => (s.key === key ? shot : s)) : [...desk.shots, shot], view: key });
  void pump();
}

/** Lines up the recorded readings of a sample in the order the story happened. They play once its page is open. */
export function replaySample(c: CaseView, only?: EvidenceKind) {
  clear();
  const order: EvidenceKind[] = ["order", "delivery", "rejection", "chat"];
  const shown = c.evidence.filter((e) => e.lines?.length && (!only || e.kind === only)).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  for (const e of shown) script.set(e.id, e.lines!);
  hurry = false;
  set({
    caseId: c.id, thinking: false, replay: true, view: shown[0]?.id ?? null,
    shots: shown.map((e) => ({ key: e.id, evidenceId: e.id, name: e.filename, image: true, url: `/api/cases/${c.id}/files/${e.id}`, state: "waiting", lines: [], kind: e.kind })),
  });
}

export function skipReplay() {
  hurry = true;
}

/** Shows lines at a pace the eye can follow. The model is faster than that. */
function pacer(key: string) {
  const queue: EvidenceLine[] = [];
  let ended = false;
  const finished = (async () => {
    while (!ended || queue.length) {
      const line = queue.shift();
      if (line) {
        const shot = desk.shots.find((s) => s.key === key);
        if (!shot) return;
        patch(key, { lines: [...shot.lines, line] });
        await wait(calm() ? 0 : 150);
      } else await new Promise((r) => setTimeout(r, 30));
    }
  })();
  return { push: (l: EvidenceLine) => void queue.push(l), end: () => { ended = true; return finished; } };
}

async function play(shot: Shot) {
  patch(shot.key, { state: "reading", lines: [] });
  set({ view: shot.key });
  await wait(450);
  const pace = pacer(shot.key);
  for (const line of script.get(shot.key) ?? []) pace.push(line);
  await pace.end();
  patch(shot.key, { state: "done" });
  await wait(calm() ? 0 : 1100);
}

async function read(id: string, shot: Shot): Promise<boolean> {
  set({ view: shot.key });
  const picked = files.get(shot.key);
  const input = picked ? { file: await forReading(picked).catch(() => picked) } : { evidenceId: shot.evidenceId ?? "" };
  let waited = 0;
  for (let attempt = 1; there(shot.key); attempt++) {
    patch(shot.key, { state: "reading", lines: [], until: undefined });
    const pace = pacer(shot.key);
    try {
      const out = await readPicture(id, input, attempt > 3 || waited > 60, (e) => {
        if ("kind" in e) patch(shot.key, { kind: e.kind });
        else pace.push(e.line);
      });
      if ("retry" in out) {
        void pace.end();
        // A long wait means that today's quota is used up: keep the picture and ask the buyer instead.
        const seconds = out.retry > 45 ? 0 : out.retry;
        waited += seconds || 99;
        if (!seconds) patch(shot.key, { plain: true });
        if (seconds) {
          patch(shot.key, { state: "cooling", lines: [], until: Date.now() + seconds * 1000 });
          await new Promise((r) => setTimeout(r, seconds * 1000 + 300));
        }
        continue;
      }
      await pace.end();
      if (desk.caseId !== id) return false;
      const ev = out.case.evidence.find((e) => e.id === out.added);
      rememberCase(out.case);
      if (out.duplicate && desk.shots.some((s) => s.evidenceId === out.added && s.key !== shot.key)) dropShot(shot.key);
      else patch(shot.key, { state: "done", evidenceId: out.added, kind: ev?.kind });
      files.delete(shot.key);
      await wait(calm() ? 0 : 700);
      return true;
    } catch (e) {
      void pace.end();
      patch(shot.key, { state: "error", error: e instanceof Error ? e.message : "failed", until: undefined });
      return false;
    }
  }
  return false;
}

async function pump() {
  if (running || !desk.caseId) return;
  running = true;
  hurry = false;
  const id = desk.caseId;
  let fresh = false;
  try {
    for (;;) {
      const shot = desk.caseId === id ? desk.shots.find((s) => s.state === "waiting") : undefined;
      if (shot) {
        if (desk.replay) await play(shot);
        else fresh = (await read(id, shot)) || fresh;
        continue;
      }
      // Back to the picture that decides: the page picks the chat when there is one.
      if (desk.replay || fresh) set({ replay: false, view: null });
      if (!(fresh || story) || desk.caseId !== id) break;
      fresh = story = false;
      set({ thinking: true });
      const c = await runIntake(id).catch(() => null);
      if (c && desk.caseId === id) rememberCase(c);
      set({ thinking: false });
    }
  } finally {
    running = false;
  }
  // Another case opened while this one was still being read.
  if (desk.caseId && desk.caseId !== id) void pump();
}
