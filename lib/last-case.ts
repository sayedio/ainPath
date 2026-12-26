/** Remembers which case was open on this device, so closing the tab does not lose it. */
const KEY = "ainpath.case";
const EVENT = "ainpath-case";

export function lastCase(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setLastCase(id: string | null) {
  try {
    if (id) localStorage.setItem(KEY, id);
    else localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* private window: nothing to remember */
  }
}

export function onLastCase(listener: () => void) {
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

const DRAFT = "ainpath.story.";

/** A half-typed story. It stays on this device until it is saved with the case, or the case is deleted. */
export function storyDraft(caseId: string | null): string | null {
  try {
    return localStorage.getItem(DRAFT + (caseId ?? "new"));
  } catch {
    return null;
  }
}

export function keepStoryDraft(caseId: string | null, text: string | null) {
  try {
    if (text) localStorage.setItem(DRAFT + (caseId ?? "new"), text);
    else localStorage.removeItem(DRAFT + (caseId ?? "new"));
  } catch {
    /* private window: the text is still on the screen */
  }
}
