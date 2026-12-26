"use client";

// What this browser remembers about being counted: a random id, and the
// visitor's answer if they were asked. Without storage nobody is counted.

export const VISITOR_KEY = "flashy:v1:visitor";
export const CHOICE_KEY = "flashy:v1:visits-ok"; // "yes" | "no"

/** Undefined when the browser blocks storage. */
export function readVisitChoice(): { id: string | null; choice: string | null } | undefined {
  try {
    return { id: window.localStorage.getItem(VISITOR_KEY), choice: window.localStorage.getItem(CHOICE_KEY) };
  } catch {
    return undefined;
  }
}

function save(change: (s: Storage) => void): boolean {
  try {
    change(window.localStorage);
    // Browsers only tell other tabs, and this page's components listen too.
    window.dispatchEvent(new StorageEvent("storage"));
    return true;
  } catch {
    return false;
  }
}

/** Creates the random id, unless another tab just did. False when it can't be kept. */
export const createVisitor = () => save((s) => s.getItem(VISITOR_KEY) ?? s.setItem(VISITOR_KEY, crypto.randomUUID()));

export function setVisitChoice(ok: boolean): boolean {
  return save((s) => {
    s.setItem(CHOICE_KEY, ok ? "yes" : "no");
    if (!ok) s.removeItem(VISITOR_KEY);
    else if (!s.getItem(VISITOR_KEY)) s.setItem(VISITOR_KEY, crypto.randomUUID());
  });
}
