"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ClipboardPaste, ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n/context";
import { looksLikeChat } from "@/lib/infer";
import { cn } from "@/lib/utils";

const ACCEPT = "image/png,image/jpeg,image/webp,application/pdf,text/plain";
const asChat = (text: string) => new File([text], "chat.txt", { type: "text/plain" });

/** Drawings of what helps, so nobody has to know a word for it. */
const PAPERS = [
  { id: "chat", en: "Chat with the seller", bn: "বিক্রেতার সঙ্গে চ্যাট" },
  { id: "order", en: "Order page", bn: "অর্ডারের পেজ" },
  { id: "parcel", en: "The parcel or item", bn: "পার্সেল বা পণ্য" },
  { id: "rejected", en: "“Rejected” message", bn: "বাতিলের মেসেজ" },
] as const;

function Paper({ id }: { id: (typeof PAPERS)[number]["id"] }) {
  const ink = "var(--muted-foreground)";
  return (
    <svg viewBox="0 0 72 92" aria-hidden className="h-20 w-auto sm:h-24" fill="none" stroke={ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="6" y="4" width="60" height="84" rx="6" fill="var(--card)" />
      {id === "chat" && <><rect x="13" y="16" width="34" height="13" rx="6" /><rect x="13" y="36" width="38" height="13" rx="6" /><rect x="33" y="57" width="26" height="13" rx="6" fill="var(--primary)" stroke="none" /></>}
      {id === "order" && <><rect x="13" y="14" width="18" height="18" rx="3" /><path d="M38 18h20M38 27h13M13 44h46M13 55h46M13 66h30" /><path d="M46 74l4 4 9-9" stroke="var(--primary)" strokeWidth="2.4" /></>}
      {id === "parcel" && <><path d="M36 22l22 10v26L36 68 14 58V32z" /><path d="M14 32l22 10 22-10M36 42v26" /><path d="M25 27l22 10" stroke="var(--primary)" strokeWidth="2.4" /></>}
      {id === "rejected" && <><path d="M13 20h32M13 31h46M13 42h40" /><rect x="15" y="54" width="42" height="17" rx="2.5" transform="rotate(-6 36 62)" stroke="var(--risk)" strokeWidth="2.2" /><path d="M25 65l22-4" stroke="var(--risk)" strokeWidth="2.2" /></>}
    </svg>
  );
}

/** Choose, photograph, drop or paste. The large form is the first thing a new buyer sees. */
export function GiveProof({ large, onFiles, disabled }: { large?: boolean; onFiles: (files: File[]) => void; disabled?: boolean }) {
  const { T } = useI18n();
  const pick = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [text, setText] = useState("");

  // Ctrl+V or ⌘V anywhere on the page: a copied screenshot, or copied chat text.
  useEffect(() => {
    if (disabled) return;
    const onPaste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])];
      if (files.length) {
        e.preventDefault();
        onFiles(files);
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const words = e.clipboardData?.getData("text/plain") ?? "";
      if (looksLikeChat(words)) onFiles([asChat(words)]);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [onFiles, disabled]);

  // A picture dropped anywhere on the page counts. Without this the browser would leave the page to open it.
  useEffect(() => {
    const over = (e: DragEvent) => { if (e.dataTransfer?.types.includes("Files")) { e.preventDefault(); setOver(true); } };
    const leave = (e: DragEvent) => { if (!e.relatedTarget) setOver(false); };
    const drop = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      setOver(false);
      if (!disabled && e.dataTransfer.files.length) onFiles([...e.dataTransfer.files]);
    };
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, [onFiles, disabled]);

  const take = (list: FileList | null) => {
    if (list?.length) onFiles([...list]);
  };
  const inputs = (
    <>
      <input ref={pick} type="file" multiple accept={ACCEPT} className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
      <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
    </>
  );
  const pasteBox = pasting && (
    <div className="mt-4 w-full text-left">
      <label htmlFor="paste-chat" className="text-sm font-medium">{T("Paste the chat here", "চ্যাটের লেখা এখানে পেস্ট করুন")}</label>
      <Textarea
        id="paste-chat" rows={5} autoFocus value={text} onChange={(e) => setText(e.target.value)} className="mt-2 bg-background text-base"
        placeholder={T("Shop: Please confirm your address\nMe: Yes, that is fine", "দোকান: ঠিকানাটা কনফার্ম করুন\nআমি: হ্যাঁ, ঠিক আছে")}
      />
      <div className="mt-3 flex gap-2">
        <Button type="button" disabled={text.trim().length < 5} onClick={() => { onFiles([asChat(text)]); setText(""); setPasting(false); }}>{T("Read this chat", "এই চ্যাট পড়ুন")}</Button>
        <Button type="button" variant="ghost" onClick={() => setPasting(false)}>{T("Cancel", "বাদ দিন")}</Button>
      </div>
    </div>
  );
  const buttons = (
    <>
      <Button type="button" size={large ? "lg" : "default"} variant={large ? "default" : "outline"} className={large ? "h-12 px-6 text-base" : ""} disabled={disabled} onClick={() => pick.current?.click()}>
        <ImagePlus aria-hidden />{large ? T("Choose pictures", "ছবি বাছুন") : T("Add pictures", "আরও ছবি দিন")}
      </Button>
      <Button type="button" size={large ? "lg" : "default"} variant="outline" className={cn("hidden pointer-coarse:inline-flex", large && "h-12 px-5 text-base")} disabled={disabled} onClick={() => camera.current?.click()}>
        <Camera aria-hidden />{T("Take a photo", "ছবি তুলুন")}
      </Button>
      <Button type="button" size={large ? "lg" : "default"} variant={large ? "outline" : "ghost"} className={large ? "h-12 px-5 text-base" : ""} disabled={disabled} aria-expanded={pasting} onClick={() => setPasting(!pasting)}>
        <ClipboardPaste aria-hidden />{T("Paste chat text", "চ্যাটের লেখা পেস্ট করুন")}
      </Button>
    </>
  );

  if (!large) return <div><div className="flex flex-wrap gap-2">{buttons}</div>{inputs}{pasteBox}</div>;
  return (
    <div
      className={cn(
        "rounded-2xl border border-dashed px-4 py-7 text-center transition-colors duration-200 sm:px-8 sm:py-10",
        over ? "border-primary bg-primary/10" : "border-foreground/25 bg-card/60",
      )}
    >
      <ul className="mx-auto grid max-w-xl grid-cols-4 gap-2 sm:gap-4">
        {PAPERS.map((p) => (
          <li key={p.id} className="grid justify-items-center gap-2">
            <Paper id={p.id} />
            <span className="text-[0.8125rem] leading-snug text-muted-foreground sm:text-sm">{T(p.en, p.bn)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-muted-foreground">{T("Whatever you have is enough. Even one picture.", "যা আছে তা-ই যথেষ্ট। একটা ছবি হলেও চলবে।")}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2.5">{buttons}</div>
      <p className="mt-4 hidden text-sm text-muted-foreground pointer-fine:block">{T("Or drop them here, or press Ctrl/⌘ + V.", "অথবা এখানে টেনে এনে ছাড়ুন, কিংবা Ctrl/⌘ + V চাপুন।")}</p>
      {inputs}
      <div className="mx-auto max-w-xl">{pasteBox}</div>
    </div>
  );
}
