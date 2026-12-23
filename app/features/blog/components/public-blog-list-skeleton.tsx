import { Skeleton } from "~/components/ui/skeleton";

export const STORY_GRID =
  "grid grid-cols-1 gap-6 sm:grid-cols-[repeat(auto-fill,minmax(320px,1fr))] sm:gap-8";

export function BlogStoryCardSkeleton() {
  return (
    <div
      aria-hidden
      className="flex h-full flex-col overflow-hidden rounded-[20px] border border-[#E5E7EB] bg-white"
    >
      <Skeleton className="h-47.5 w-full rounded-none" />
      <div className="flex flex-1 flex-col px-5.5 pt-5.5 pb-5">
        <Skeleton className="mb-3 h-3 w-28 rounded" />
        <div className="mb-3 space-y-2">
          <Skeleton className="h-4.5 w-full rounded" />
          <Skeleton className="h-4.5 w-3/4 rounded" />
        </div>
        <div className="mb-4 space-y-2">
          <Skeleton className="h-3.5 w-full rounded" />
          <Skeleton className="h-3.5 w-2/3 rounded" />
        </div>
        <div className="mt-auto flex items-center gap-3">
          <Skeleton className="h-3 w-24 rounded" />
          <Skeleton className="size-5.5 rounded-full" />
          <Skeleton className="h-3 w-20 rounded" />
        </div>
      </div>
    </div>
  );
}

export function PublicBlogGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading stories" className={STORY_GRID}>
      {Array.from({ length: count }).map((_, index) => (
        <BlogStoryCardSkeleton key={`blog-card-skeleton-${index}`} />
      ))}
    </div>
  );
}
