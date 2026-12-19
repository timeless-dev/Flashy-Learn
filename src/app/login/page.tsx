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
          <p className="font-kr text-3xl font-black text-brand-600">환영합니다</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink">Save your progress</h1>
          <p className="mt-1 text-sm text-slate-500">Sync your reviews, streak and scores across all your devices.</p>
        </div>
        <Suspense fallback={<Skeleton className="h-96" />}>
          <LoginForm />
        </Suspense>
      </main>
    </>
  );
}
