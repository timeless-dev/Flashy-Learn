import type { Metadata } from "next";
import { Suspense } from "react";
import { FeedbackInbox } from "@/components/admin/feedback";

export const metadata: Metadata = { title: "Feedback · Admin" };

// Nothing of this page is rendered until the gate knows who is asking.
export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FeedbackInbox />
    </Suspense>
  );
}
