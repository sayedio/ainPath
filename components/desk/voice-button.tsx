"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { BusySpinner } from "@/components/busy-overlay";
import { Button } from "@/components/ui/button";
import { voiceToText } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";

const LIMIT = 90;
const canRecord = () => "MediaRecorder" in window && !!navigator.mediaDevices?.getUserMedia;
const noChange = () => () => {};

/** Speak instead of typing. The words come back as text for the buyer to check. The sound is not kept. */
export function VoiceButton({ caseId, onText }: { caseId: () => Promise<string | null>; onText: (text: string) => void }) {
  const { T, lang, fmt } = useI18n();
  const [state, setState] = useState<"idle" | "starting" | "recording" | "sending">("idle");
  const [seconds, setSeconds] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  // Browsers offer the microphone only on a secure address, so the button is not shown where it cannot work.
  const possible = useSyncExternalStore(noChange, canRecord, () => false);

  useEffect(() => {
    if (state !== "recording") return;
    const timer = setInterval(() => setSeconds((s) => {
      if (s + 1 >= LIMIT) recorder.current?.stop();
      return s + 1;
    }), 1000);
    return () => clearInterval(timer);
  }, [state]);
  useEffect(() => () => {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);

  async function start() {
    const id = await caseId();
    if (!id) return;
    // A microphone needs a moment to wake up. Until then nothing is recorded, so say so.
    setState("starting");
    let mic: MediaStream;
    try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setState("idle");
      return void toast.error(T("The microphone is off. Allow it in the browser, or type instead.", "মাইক বন্ধ আছে। ব্রাউজারে অনুমতি দিন, অথবা লিখে দিন।"));
    }
    const parts: Blob[] = [];
    const r = new MediaRecorder(mic);
    recorder.current = r;
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    r.onstop = async () => {
      mic.getTracks().forEach((t) => t.stop());
      setState("sending");
      try {
        onText(await voiceToText(id, new Blob(parts, { type: r.mimeType }), lang));
      } catch (e) {
        const why = e instanceof Error ? e.message : "";
        toast.error(why === "ai-busy"
          ? T("Too many people are using it now. Try again in a minute, or type.", "এখন অনেকে ব্যবহার করছেন। এক মিনিট পর আবার বলুন, অথবা লিখুন।")
          : T("We could not hear that. Try again closer to the phone, or type.", "কথা বোঝা যায়নি। ফোনের কাছে এসে আবার বলুন, অথবা লিখুন।"));
      }
      setState("idle");
    };
    setSeconds(0);
    r.start();
    setState("recording");
  }

  if (!possible) return null;
  if (state === "starting" || state === "sending")
    return (
      <Button type="button" variant="outline" disabled>
        <BusySpinner className="size-4" />
        {state === "starting" ? T("Wait, starting the microphone", "একটু থামুন, মাইক চালু হচ্ছে") : T("Writing it down", "লেখা হচ্ছে")}
      </Button>
    );
  if (state === "recording")
    return (
      <Button type="button" variant="outline" className="border-risk text-risk" onClick={() => recorder.current?.stop()}>
        <Square aria-hidden className="fill-current" />
        {fmt(T("Stop · {n} s", "থামান · {n} সেকেন্ড"), { n: seconds })}
      </Button>
    );
  return (
    <Button type="button" variant="outline" onClick={() => void start()}>
      <Mic aria-hidden />
      {T("Say it", "মুখে বলুন")}
    </Button>
  );
}
