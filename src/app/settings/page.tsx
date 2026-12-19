import type { Metadata } from "next";
import { SimpleHeader } from "@/components/nav/simple-header";
import { SettingsForm } from "@/components/settings-form";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <SimpleHeader />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Settings</h1>
        <p className="mt-1 mb-6 text-sm text-slate-500">Tune how you study. Changes save automatically.</p>
        <SettingsForm />
      </main>
    </>
  );
}
