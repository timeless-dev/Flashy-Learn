import type { Metadata } from "next";
import { Suspense } from "react";
import { PartnerSummary } from "@/components/admin/partner-summary";

export const metadata: Metadata = { title: "Partner summary · Admin" };

// Nothing of this page is rendered until the gate knows who is asking.
export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PartnerSummary />
    </Suspense>
  );
}
