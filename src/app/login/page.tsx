import type { Metadata } from "next";
import { NO_INDEX } from "@/lib/seo";
import { Suspense } from "react";
import { FeedbackButton } from "@/components/feedback-button";
import { LoginForm } from "@/components/login-form";
import { SimpleHeader } from "@/components/nav/simple-header";
import { Skeleton } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Sign in or sign up", robots: NO_INDEX };

export default function LoginPage() {
  return (
    <>
      <SimpleHeader />
      <main className="mx-auto max-w-md px-4 pb-24 pt-8 sm:pt-16">
        <Suspense fallback={<Skeleton className="h-96" />}>
          <LoginForm />
        </Suspense>
      </main>
      <FeedbackButton />
    </>
  );
}
