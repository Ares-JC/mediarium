import { Trans } from "@lingui/react/macro";
import { IconHistory, IconSettings } from "@tabler/icons-react";
import { createFileRoute, Link } from "@tanstack/react-router";

import { StatsSectionSkeleton } from "@/components/dashboard/stats-display";
import { StatsSection } from "@/components/dashboard/stats-section";
import { RouteError } from "@/components/route-error";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { orpc } from "@/lib/orpc/client";

/** The user's own page: who they are, their numbers, and the way to Settings and History. */
export const Route = createFileRoute("/_app/profile")({
  staleTime: 30_000,
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(
        orpc.tracking.stats.queryOptions({ input: { type: "movie", period: "this_month" } }),
      ),
      context.queryClient.ensureQueryData(
        orpc.tracking.stats.queryOptions({ input: { type: "episode", period: "this_week" } }),
      ),
      context.queryClient.ensureQueryData(orpc.library.stats.queryOptions()),
    ]);
  },
  head: () => ({ meta: [{ title: "Profile — Mediarium" }] }),
  pendingComponent: ProfileSkeleton,
  errorComponent: RouteError,
  component: ProfilePage,
});

function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="size-16 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
      <StatsSectionSkeleton />
    </div>
  );
}

function ProfilePage() {
  const { session } = Route.useRouteContext();
  const { name, email, image, role } = session.user;
  const initial = name?.charAt(0).toUpperCase() ?? "?";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar className="size-16">
          <AvatarImage src={image || undefined} alt={name} />
          <AvatarFallback className="bg-primary/10 font-display text-primary text-2xl">
            {initial}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <h1 className="font-display truncate text-3xl tracking-tight sm:text-4xl">
            {name}
            {role === "admin" && (
              <Badge className="bg-primary/10 text-primary ms-2 rounded-md border-0 align-middle">
                <Trans>Admin</Trans>
              </Badge>
            )}
          </h1>
          <p className="text-muted-foreground mt-1 truncate text-base">{email}</p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Link
            to="/history"
            className="border-border/60 bg-card/50 hover:bg-card hover:border-primary/30 inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors sm:flex-none"
          >
            <IconHistory aria-hidden={true} className="size-4" />
            <Trans>History</Trans>
          </Link>
          <Link
            to="/settings"
            className="border-border/60 bg-card/50 hover:bg-card hover:border-primary/30 inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors sm:flex-none"
          >
            <IconSettings aria-hidden={true} className="size-4" />
            <Trans>Settings</Trans>
          </Link>
        </div>
      </div>
      <StatsSection />
    </div>
  );
}
