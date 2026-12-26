"use client";

import { Loader2 } from "lucide-react";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";

/** Asks before something that affects a person. */
export function Confirm({ title, action, busy, onConfirm, onClose, children }: { title: string; action: string; busy: boolean; onConfirm: () => void; onClose: () => void; children: React.ReactNode }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="leading-relaxed text-slate-700 [overflow-wrap:anywhere]">{children}</div>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" size="lg" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="danger" size="lg" disabled={busy} onClick={onConfirm}>
          {busy && <Loader2 className="size-4 animate-spin" />} {action}
        </Button>
      </div>
    </Dialog>
  );
}
