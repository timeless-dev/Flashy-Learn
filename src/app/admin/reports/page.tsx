import type { Metadata } from "next";
import { Suspense } from "react";
import { Reports } from "@/components/admin/reports";

export const metadata: Metadata = { title: "Reports · Admin" };

// Nothing of this page is rendered until the gate knows who is asking.
export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Reports />
    </Suspense>
  );
}
