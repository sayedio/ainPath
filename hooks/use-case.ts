"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import type { CaseView } from "@/lib/types";
import { getCase } from "@/lib/client";
import { lastCase, setLastCase } from "@/lib/last-case";
import { useI18n } from "@/lib/i18n/context";

/** One copy of each case, shared by every screen, so moving between steps never reloads it. */
type Entry = { data: CaseView | null; error: "missing" | "failed" | null };
const EMPTY: Entry = { data: null, error: null };
const cases = new Map<string, Entry>();
const listeners = new Set<() => void>();
const pending = new Map<string, Promise<CaseView | null>>();

function put(id: string, entry: Entry) {
  cases.set(id, entry);
  listeners.forEach((l) => l());
}

export function rememberCase(c: CaseView) {
  put(c.id, { data: c, error: null });
}

export function forgetCase(id: string) {
  cases.delete(id);
}

function load(id: string): Promise<CaseView | null> {
  const running = pending.get(id);
  if (running) return running;
  const request = getCase(id)
    .then((c) => {
      put(id, { data: c, error: null });
      setLastCase(id);
      return c;
    })
    .catch((e: Error & { status?: number }) => {
      if ((e.status === 404 || e.status === 410) && lastCase() === id) setLastCase(null);
      put(id, { data: cases.get(id)?.data ?? null, error: e.status === 404 || e.status === 410 ? "missing" : "failed" });
      return null;
    })
    .finally(() => pending.delete(id));
  pending.set(id, request);
  return request;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useCase(id: string) {
  const entry = useSyncExternalStore(subscribe, () => cases.get(id) ?? EMPTY, () => EMPTY);
  useEffect(() => {
    if (id && !cases.get(id)) void load(id);
  }, [id]);
  const refresh = useCallback(() => {
    if (!cases.get(id)?.data) put(id, EMPTY);
    return load(id);
  }, [id]);
  return {
    data: entry.data,
    setData: rememberCase,
    error: entry.data ? null : entry.error,
    loading: !entry.data && !entry.error,
    refresh,
  };
}

/** Runs one server action at a time and says plainly what went wrong if it fails. */
export function useCaseAction(id: string) {
  const { T } = useI18n();
  const [busy, setBusy] = useState<string | null>(null);
  const run = useCallback(
    async (name: string, action: () => Promise<CaseView | void>): Promise<boolean> => {
      setBusy(name);
      try {
        const c = await action();
        if (c) rememberCase(c);
        return true;
      } catch (e) {
        const { status, message } = e as Error & { status?: number };
        if (status === 409) {
          await load(id);
          toast.error(T("This case changed in another window. Showing the latest version.", "অন্য উইন্ডোতে কেসটি বদলেছে। এখন সর্বশেষ তথ্য দেখানো হচ্ছে।"));
        } else if (status === 429) {
          toast.error(T("Too many requests. Wait a minute and try again.", "অনেকবার চেষ্টা হয়েছে। এক মিনিট পর আবার করুন।"));
        } else if (message === "invalid-fact-value") {
          toast.error(T("That date or answer is not valid.", "এই তারিখ বা উত্তরটি ঠিক নয়।"));
        } else {
          toast.error(T("That did not save. Check your connection and try again.", "সেভ হয়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"));
        }
        return false;
      } finally {
        setBusy(null);
      }
    },
    [T, id],
  );
  return { busy, run };
}
