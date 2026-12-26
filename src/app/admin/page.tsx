import type { Metadata } from "next";
import { Suspense } from "react";
import { Overview } from "@/components/admin/overview";

export const metadata: Metadata = { title: "Admin" };

// Nothing of this page is rendered until the gate knows who is asking.
export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Overview />
    </Suspense>
  );
}
