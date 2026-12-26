import type { Metadata } from "next";
import { Suspense } from "react";
import { Words } from "@/components/admin/words";
import { getLanguages } from "@/lib/content";

export const metadata: Metadata = { title: "Words · Admin" };

// Nothing of this page is rendered until the gate knows who is asking.
export const instant = false;

export default async function Page() {
  const languages = (await getLanguages()).map(({ code, name }) => ({ code, name }));
  return (
    <Suspense fallback={null}>
      <Words languages={languages} />
    </Suspense>
  );
}
