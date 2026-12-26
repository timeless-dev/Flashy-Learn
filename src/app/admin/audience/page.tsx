import type { Metadata } from "next";
import { Suspense } from "react";
import { Audience } from "@/components/admin/audience";

export const metadata: Metadata = { title: "Audience · Admin" };

// Nothing of this page is rendered until the gate knows who is asking.
export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Audience />
    </Suspense>
  );
}
