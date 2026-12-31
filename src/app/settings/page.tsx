import type { Metadata } from "next";
import { NO_INDEX } from "@/lib/seo";
import { FeedbackButton } from "@/components/feedback-button";
import { SimpleHeader } from "@/components/nav/simple-header";
import { SettingsForm } from "@/components/settings-form";

export const metadata: Metadata = { title: "Settings", robots: NO_INDEX };

export default function SettingsPage() {
  return (
    <>
      <SimpleHeader />
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-8 sm:px-6">
        <h1 className="font-display uppercase text-ink text-5xl leading-[0.9] sm:text-6xl">Settings</h1>
        <p className="mt-1 mb-6 text-sm text-slate-500">Tune how you study. Changes save automatically.</p>
        <SettingsForm />
      </main>
      <FeedbackButton />
    </>
  );
}
