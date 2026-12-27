"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { useEffect } from "react";
import { ADMIN_MIGRATION, AdminUnavailable, isAdmin } from "@/lib/admin";
import { useProgress } from "@/lib/progress/provider";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Logo } from "../nav/logo";
import { markAdminBrowser } from "../visit-counter";
import { Button, buttonVariants } from "../ui/button";
import { AdminNav } from "./admin-nav";
import { useAdmin } from "./use-admin";

/** Decides what /admin shows. The data itself is guarded by the database, not here. */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useProgress();
  const access = useAdmin(authReady && user ? user.id : null, isAdmin);
  const admin = access.data === true;
  useEffect(() => {
    if (admin) markAdminBrowser();
  }, [admin]);

  if (!isSupabaseConfigured) {
    return <Notice title="Connect a database first">The admin panel needs Supabase. The README explains how to connect it.</Notice>;
  }
  if (authReady && !user) {
    return (
      <Notice title="Sign in first">
        This page is for the people who run Wordopus.
        <Link href="/login?next=/admin" className={buttonVariants({ variant: "dark", size: "lg", className: "mt-6 flex" })}>
          Sign in
        </Link>
      </Notice>
    );
  }
  if (access.error instanceof AdminUnavailable) {
    return (
      <Notice title="One step left">
        Open the SQL editor in Supabase, run <code className="break-all rounded-md bg-slate-100 px-1.5 py-0.5 text-sm">{ADMIN_MIGRATION}</code> and add yourself as an admin. The README has the exact line.
      </Notice>
    );
  }
  if (access.error && access.data === null) {
    return (
      <Notice title="Couldn’t check your access">
        {access.error.message}
        <Button variant="dark" size="lg" className="mt-6 w-full" onClick={access.reload}>
          Try again
        </Button>
      </Notice>
    );
  }
  if (access.data === false) notFound();

  return (
    <>
      <AdminNav />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:p-0">
        {access.data ? children : <p className="py-20 text-center text-slate-500">Checking your access…</p>}
      </main>
    </>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="surface w-full max-w-md p-7">
        <Logo className="text-ink" />
        <h1 className="font-display mt-6 text-4xl uppercase leading-none text-ink">{title}</h1>
        <div className="mt-3 leading-relaxed text-slate-700">{children}</div>
      </div>
    </main>
  );
}
