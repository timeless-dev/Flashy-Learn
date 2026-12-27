"use client";

import type { User } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { getBrowserSupabase } from "../supabase/client";
import { isSupabaseConfigured } from "../supabase/config";
import { localStore } from "./local-store";
import { createRemoteStore } from "./supabase-store";
import { DEFAULT_SETTINGS, readSettings, type ProgressStore, type Settings } from "./types";
import { loadHiddenWords, visibleStore } from "./visible-store";

interface ProgressContextValue {
  store: ProgressStore;
  user: User | null;
  authReady: boolean;
  settings: Settings;
  /** False until the settings saved on this device or account have been read. */
  settingsReady: boolean;
  updateSettings: (patch: Partial<Settings>) => void;
  /** Increments whenever progress changes, so views can refetch. */
  version: number;
  notifyChange: () => void;
  signOut: () => Promise<void>;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

async function moveGuestProgressToAccount(remote: ReturnType<typeof createRemoteStore>) {
  const langs = localStore.languagesWithProgress();
  let moved = 0;
  for (const lang of langs) {
    const local = await localStore.loadStates(lang);
    if (!local.size) continue;
    const existing = await remote.loadStates(lang);
    const toUpsert = [...local.values()].filter((rec) => {
      const cur = existing.get(rec.card_id);
      return !cur || (rec.last_review ?? "") > (cur.last_review ?? "");
    });
    await remote.upsertStates(toUpsert);
    await remote.insertLogs(localStore.allLogs(lang));
    moved += toUpsert.length;
  }
  for (const a of localStore.allActivity()) {
    await remote.bumpActivity(a.language_code, a.day, a);
  }
  await remote.insertQuizzes(localStore.allLessonAttempts());
  localStore.clearProgress();
  return moved;
}

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [settingsFrom, setSettingsFrom] = useState<ProgressStore | null>(null);
  const [version, setVersion] = useState(0);
  const syncedFor = useRef<string | null>(null);

  const store: ProgressStore = useMemo(() => {
    const db = getBrowserSupabase();
    if (!db) return localStore;
    return visibleStore(user ? createRemoteStore(db, user.id) : localStore, loadHiddenWords);
  }, [user]);

  // Auth session
  useEffect(() => {
    const db = getBrowserSupabase();
    if (!db) return;
    let mounted = true;
    // Supabase reports the same session again now and then (a renewed token, coming back to the tab). Keeping the user
    // object keeps the store, so that a session in progress doesn't start over.
    const show = (next: User | null) => setUser((prev) => (prev?.id === next?.id ? prev : next));
    db.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      show(data.session?.user ?? null);
      setAuthReady(true);
    });
    const { data: sub } = db.auth.onAuthStateChange((_event, session) => {
      show(session?.user ?? null);
      setAuthReady(true);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // When a guest signs in, move their on-device progress into the account once.
  useEffect(() => {
    const db = getBrowserSupabase();
    if (!user || !db || syncedFor.current === user.id) return;
    syncedFor.current = user.id;
    if (!localStore.languagesWithProgress().length && !localStore.allLessonAttempts().length) return;
    const remote = createRemoteStore(db, user.id);
    moveGuestProgressToAccount(remote)
      .then((n) => {
        if (n > 0) toast.success(`Synced ${n} cards from this device to your account`);
        setVersion((v) => v + 1);
      })
      .catch((e) => toast.error(`Couldn't sync device progress: ${e.message}`));
  }, [user]);

  // Settings follow the active store (device or account).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const saved = (await store.loadSettings()) ?? (store.kind === "remote" ? await localStore.loadSettings() : null);
        if (!cancelled) setSettings(readSettings(saved));
      } catch {
        if (!cancelled) setSettings(DEFAULT_SETTINGS);
      }
      if (!cancelled) setSettingsFrom(store);
    })();
    return () => {
      cancelled = true;
    };
  }, [store]);

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        store.saveSettings(next).catch((e) => toast.error(`Couldn't save settings: ${e.message}`));
        if (store.kind === "remote") localStore.saveSettings(next);
        return next;
      });
    },
    [store],
  );

  const notifyChange = useCallback(() => setVersion((v) => v + 1), []);

  const signOut = useCallback(async () => {
    const db = getBrowserSupabase();
    await db?.auth.signOut();
    setUser(null);
    toast("Signed out");
  }, []);

  const settingsReady = settingsFrom === store;
  const value = useMemo(
    () => ({ store, user, authReady, settings, settingsReady, updateSettings, version, notifyChange, signOut }),
    [store, user, authReady, settings, settingsReady, updateSettings, version, notifyChange, signOut],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used inside <ProgressProvider>");
  return ctx;
}
