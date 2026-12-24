import Link from "next/link";
import { Onigiri, Panda, Sun, Tiger } from "@/components/art/illustrations";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-screen p-3 sm:p-4">
      <div className="poster grid place-items-center bg-candy px-5 py-16 text-center text-ink">
        <div>
          <div className="flex justify-center -space-x-3">
            {[Tiger, Onigiri, Panda, Sun].map((Art, i) => (
              <Art key={i} className={`w-20 sm:w-32 ${i % 2 ? "rotate-6" : "-rotate-6"}`} />
            ))}
          </div>
          <h1 className="font-display mt-8 text-[clamp(4rem,17vw,10rem)] uppercase leading-[0.86]">Lost for words</h1>
          <p className="mx-auto mt-5 max-w-md text-balance text-lg font-medium leading-snug">
            We couldn’t find that page. It may have moved, or that language isn’t open yet.
          </p>
          <Link href="/" className={buttonVariants({ size: "xl", variant: "dark", className: "mt-8" })}>
            Go home
          </Link>
        </div>
      </div>
    </main>
  );
}
