import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";

import { ContinueWatchingCard, type ContinueWatchingItemProps } from "./continue-watching-card";

function ContinueWatchingSkeleton() {
  return (
    <div className="w-72 shrink-0 sm:w-80">
      <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
    </div>
  );
}

export function ContinueWatchingSectionSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Skeleton className="size-5 rounded" />
        <Skeleton className="h-6 w-40" />
      </div>
      <div className="-mx-4 flex gap-4 overflow-hidden px-4 sm:-mx-0 sm:px-0">
        <ContinueWatchingSkeleton />
        <ContinueWatchingSkeleton />
        <ContinueWatchingSkeleton />
        <ContinueWatchingSkeleton />
      </div>
    </div>
  );
}

export function ContinueWatchingList({ items }: { items: ContinueWatchingItemProps[] }) {
  return (
    <ScrollArea
      scrollFade
      hideScrollbar
      className="-mx-4 sm:-mx-0 [&_[data-slot=scroll-area-content]]:px-px"
    >
      <div className="flex gap-4 px-4 py-2 sm:px-0">
        {items.map((item, i) => (
          <div key={item.title.id} className="shrink-0">
            <div
              className="animate-stagger-item"
              style={{ "--stagger-index": i } as React.CSSProperties}
            >
              <ContinueWatchingCard item={item} />
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
