import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";
import { SimpleHeader } from "@/components/nav/simple-header";
import { Skeleton } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <>
      <SimpleHeader />
      <main className="mx-auto max-w-md px-4 py-10 sm:py-16">
        <div className="mb-6 text-center">
          <h1 className="font-display uppercase text-ink text-4xl leading-none sm:text-5xl">Save your progress</h1>
          <p className="mt-1 text-sm text-slate-500">Sync your reviews, streak and scores across all your devices.</p>
        </div>
        <Suspense fallback={<Skeleton className="h-96" />}>
          <LoginForm />
        </Suspense>
      </main>
    </>
  );
}
