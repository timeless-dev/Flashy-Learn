"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

/**
 * A small window over the page. Mount it to open it. The browser keeps the focus
 * inside, closes it on Escape and gives the focus back. Nothing typed or tapped in
 * it reaches the page behind, whose cards flip on a tap and listen for keys.
 */
export function Dialog({ title, onClose, className, children }: { title: string; onClose: () => void; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const outside = useRef(false);
  useEffect(() => {
    const el = ref.current;
    const from = document.activeElement;
    if (el && !el.open) el.showModal();
    return () => {
      el?.close();
      if (from instanceof HTMLElement && from.isConnected) from.focus();
    };
  }, []);
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }}
      onKeyDown={stop}
      onPointerDown={(e) => {
        outside.current = e.target === ref.current;
      }}
      onClick={(e) => {
        e.stopPropagation();
        // The dark area around it. Selecting text and letting go out there doesn't count.
        if (e.target === ref.current && outside.current) onClose();
      }}
      className={cn("m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-[1.75rem] bg-card p-0 text-left text-ink shadow-lift backdrop:bg-ink/55", className)}
    >
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={id} className="font-display text-3xl uppercase leading-none">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-2 grid size-10 shrink-0 place-items-center rounded-full text-slate-600 hover:bg-ink/5 hover:text-ink">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>,
    document.body,
  );
}
