import type { Metadata } from "next";
import { Suspense } from "react";
import { Categories } from "@/components/admin/categories";
import { getLanguages } from "@/lib/content";

export const metadata: Metadata = { title: "Categories · Admin" };

// Nothing of this page is rendered until the gate knows who is asking.
export const instant = false;

export default async function Page() {
  const languages = (await getLanguages()).map(({ code, name }) => ({ code, name }));
  return (
    <Suspense fallback={null}>
      <Categories languages={languages} />
    </Suspense>
  );
}
