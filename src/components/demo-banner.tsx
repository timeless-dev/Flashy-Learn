import { Database } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/** Shown only until Supabase env vars are set. */
export function DemoBanner() {
  if (isSupabaseConfigured) return null;
  return (
    <div className="bg-lemon text-ink">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 text-xs sm:px-6">
        <Database className="size-3.5 shrink-0" />
        <p>
          <strong>Demo mode:</strong> content comes from <code className="rounded bg-ink/10 px-1">/content</code> and progress is saved in
          this browser. Add your Supabase keys to <code className="rounded bg-ink/10 px-1">.env.local</code> to enable accounts and the
          database.
        </p>
      </div>
    </div>
  );
}
