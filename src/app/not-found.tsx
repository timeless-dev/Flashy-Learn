import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <p className="font-kr text-6xl font-black text-brand-600">없어요</p>
        <p className="mt-2 text-sm text-slate-500">
          <i>eopseoyo</i> — “it isn’t here”
        </p>
        <h1 className="mt-6 text-2xl font-extrabold text-ink">We couldn&apos;t find that page</h1>
        <p className="mt-1 text-slate-500">It may have moved, or this language isn&apos;t available yet.</p>
        <Link href="/" className={buttonVariants({ className: "mt-6" })}>
          Go home
        </Link>
      </div>
    </main>
  );
}
