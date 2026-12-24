"use client";

import { Loader2 } from "lucide-react";
import { useId, useState } from "react";
import { saveNickname } from "@/lib/ranked";
import { Button } from "../ui/button";

export function NicknameForm({ initial = "", onSaved, onCancel }: { initial?: string; onSaved: () => void; onCancel?: () => void }) {
  const id = useId();
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await saveNickname(name);
      onSaved();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="text-left">
      <label htmlFor={id} className="text-sm font-bold text-ink">
        {initial ? "Change your nickname" : "Choose a nickname"}
      </label>
      <p id={`${id}-hint`} className="mt-0.5 text-sm leading-snug text-slate-600">
        Everyone can see it on the leaderboard with your points. Your email stays private.
      </p>
      <input
        id={id}
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        minLength={2}
        maxLength={20}
        autoComplete="off"
        aria-describedby={`${id}-hint`}
        aria-invalid={!!error}
        className="mt-3 h-12 w-full rounded-2xl border-2 border-ink/15 bg-card px-4 font-semibold text-ink outline-none transition focus:border-ink"
      />
      {error && (
        <p role="alert" className="mt-2 rounded-2xl bg-pop-rose/30 px-3.5 py-2 text-sm font-medium text-ink">
          {error}
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <Button type="submit" variant="dark" size="lg" disabled={busy} className="flex-1">
          {busy && <Loader2 className="size-4 animate-spin" />} Save nickname
        </Button>
        {onCancel && (
          <Button variant="ghost" size="lg" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
