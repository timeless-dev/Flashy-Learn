import { Skeleton } from "./ui/primitives";

// Fallbacks for the language-specific parts of each page. They mirror the final
// layout so content streams in without shifting the page.

export function CardGridSkeleton({ count = 8, className = "h-36" }: { count?: number; className?: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={className} />
      ))}
    </div>
  );
}

export function SectionSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-4" aria-hidden>
      <Skeleton className="h-6 w-56 rounded-lg" />
      <CardGridSkeleton count={count} />
    </div>
  );
}

export function DashboardSectionsSkeleton() {
  return (
    <div className="space-y-10" aria-hidden>
      <SectionSkeleton count={4} />
      <SectionSkeleton count={8} />
    </div>
  );
}

export function DeckSkeleton() {
  return (
    <div className="space-y-8" aria-hidden>
      <Skeleton className="h-4 w-24 rounded-lg" />
      <div className="flex items-start gap-5">
        <Skeleton className="size-20 shrink-0 rounded-3xl" />
        <div className="flex-1 space-y-3">
          <Skeleton className="h-8 w-64 rounded-lg" />
          <Skeleton className="h-4 w-full max-w-xl rounded-lg" />
          <Skeleton className="h-3 w-full max-w-md rounded-full" />
        </div>
      </div>
      <SectionSkeleton count={4} />
      <div className="space-y-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
    </div>
  );
}

export function LevelsHeroSkeleton() {
  return (
    <div className="space-y-8" aria-hidden>
      <Skeleton className="h-64" />
      <CardGridSkeleton count={6} className="h-40" />
    </div>
  );
}

export function AlphabetSkeleton() {
  return (
    <div className="space-y-6" aria-hidden>
      <Skeleton className="h-48" />
      <div className="grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-8">
        {Array.from({ length: 24 }, (_, i) => (
          <Skeleton key={i} className="aspect-square" />
        ))}
      </div>
    </div>
  );
}
