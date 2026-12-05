import { createFileRoute, Navigate } from "@tanstack/react-router";

import { ExploreListPage } from "@/components/explore/explore-list-page";
import { RouteError } from "@/components/route-error";
import { Skeleton } from "@/components/ui/skeleton";
import { type ExploreList, parseExploreList } from "@/lib/explore-lists";

export const Route = createFileRoute("/_app/explore")({
  // ?list=trending|movies|tv|anime opens that list on its own page ("See all")
  validateSearch: (search: Record<string, unknown>): { list?: ExploreList } => {
    const list = parseExploreList(search.list);
    return list ? { list } : {};
  },
  staleTime: 60_000,
  head: () => ({ meta: [{ title: "Explore — Mediarium" }] }),
  pendingComponent: ExploreSkeletons,
  errorComponent: RouteError,
  component: ExplorePage,
});

function ExploreSkeletons() {
  return (
    <div className="space-y-6">
      <Skeleton className="-mt-6 mr-[calc(-50vw+50%)] ml-[calc(-50vw+50%)] h-[320px] rounded-none" />
      {[1, 2, 3].map((i) => (
        <div key={i} className="space-y-4">
          <div className="flex items-center gap-2">
            <Skeleton className="size-5 rounded" />
            <Skeleton className="h-6 w-32" />
          </div>
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 8 }).map((_, j) => (
              <div key={j} className="w-[150px] shrink-0 sm:w-[180px] lg:w-[210px]">
                <Skeleton className="aspect-[2/3] w-full rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ExplorePage() {
  const { list } = Route.useSearch();
  // The rows now live in Descubrir; Explore only serves the full "See all" lists
  return list ? <ExploreListPage list={list} /> : <Navigate to="/discover" replace />;
}
