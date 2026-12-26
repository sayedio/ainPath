"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/context";
import type { Lang } from "@/lib/types";
import { cn } from "@/lib/utils";

const speech = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);
/** Only voices that live on this device, so the words are never sent away to be spoken. */
const voiceFor = (lang: Lang) => speech()?.getVoices().find((v) => v.localService && v.lang.toLowerCase().startsWith(lang));
const onVoices = (listener: () => void) => {
  const s = speech();
  s?.addEventListener?.("voiceschanged", listener);
  return () => s?.removeEventListener?.("voiceschanged", listener);
};

/** Reads something aloud, for people who read slowly. Not shown when the device has no voice for the language. */
export function Listen({ text, label, className }: { text: string; label?: string; className?: string }) {
  const { T, lang } = useI18n();
  const voice = useSyncExternalStore(onVoices, () => voiceFor(lang)?.voiceURI ?? "", () => "");
  const [on, setOn] = useState(false);
  useEffect(() => () => speech()?.cancel(), [text]);
  if (!voice) return null;

  function start() {
    const s = speech();
    const v = voiceFor(lang);
    if (!s || !v) return;
    s.cancel();
    if (on) return setOn(false);
    // One sentence at a time: some browsers stop in the middle of a long text.
    const parts = (text.match(/[^।?!.\n]+[।?!.]*/g) ?? []).map((p) => p.trim()).filter(Boolean);
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      u.voice = v;
      u.lang = v.lang;
      u.rate = 0.95;
      if (i === parts.length - 1) u.onend = () => setOn(false);
      u.onerror = () => setOn(false);
      s.speak(u);
    });
    setOn(parts.length > 0);
  }

  return (
    <Button type="button" variant="ghost" className={cn("h-11", className)} aria-pressed={on} onClick={start}>
      {on ? <Square aria-hidden className="fill-current" /> : <Volume2 aria-hidden />}
      {on ? T("Stop", "থামান") : label ?? T("Listen", "শুনুন")}
    </Button>
  );
}
