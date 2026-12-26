import type { Metadata } from "next";
import { Suspense } from "react";
import { Users } from "@/components/admin/users";

export const metadata: Metadata = { title: "Users · Admin" };

// Nothing of this page is rendered until the gate knows who is asking.
export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Users />
    </Suspense>
  );
}
