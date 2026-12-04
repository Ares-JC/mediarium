import { msg } from "@lingui/core/macro";
import { Trans, useLingui } from "@lingui/react/macro";
import {
  IconArrowRight,
  IconCalendarEvent,
  IconListCheck,
  IconPlayerPlay,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";

import { ComingSoon } from "@/components/discover/coming-soon";
import { DiscoverPills } from "@/components/discover/discover-pills";
import { ComingUp, MoviesToWatch, WatchingNow } from "@/components/following/following-lists";
import { RouteError } from "@/components/route-error";
import {
  type DiscoverKind,
  isMediaKind,
  type MediaKind,
  parseDiscoverKind,
  useLastFollowingKind,
} from "@/lib/discover-kinds";
import { orpc } from "@/lib/orpc/client";
import { i18n } from "@mediarium/i18n";

type FollowingView = "now" | "next";

/**
 * Siguiendo: what you're watching and what's coming for it, by content type. Discover is for
 * finding new things; this page is for yours. Replaces the Library and Upcoming tabs (both pages
 * are still there, linked from here).
 */
export const Route = createFileRoute("/_app/following")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { type?: DiscoverKind; view?: FollowingView } => {
    const type = parseDiscoverKind(search.type);
    return {
      ...(type ? { type } : {}),
      ...(search.view === "next" ? { view: "next" as const } : {}),
    };
  },
  head: () => ({ meta: [{ title: `${i18n._(msg`Following`)} — Mediarium` }] }),
  errorComponent: RouteError,
  component: FollowingPage,
});

function FollowingPage() {
  const { type, view } = Route.useSearch();
  const last = useLastFollowingKind();
  // No pill in the address: open the last one used
  if (!type) return <Navigate to="/following" search={{ type: last }} replace />;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <h1 className="font-display text-3xl tracking-tight sm:text-4xl">
          <Trans>Following</Trans>
        </h1>
        <DiscoverPills active={type} page="following" />
      </div>
      {isMediaKind(type) ? (
        <FollowingKind key={type} kind={type} view={view ?? "now"} />
      ) : (
        <ComingSoon kind={type} />
      )}
    </div>
  );
}

function FollowingKind({ kind, view }: { kind: MediaKind; view: FollowingView }) {
  const { t } = useLingui();
  const navigate = useNavigate({ from: Route.fullPath });
  // How many are in progress, for the count on the first button
  const { data } = useQuery(orpc.library.continueWatching.queryOptions());
  const inProgress = (data?.items ?? []).filter((item) =>
    kind === "movie"
      ? item.titleType === "movie"
      : item.titleType === "tv" && item.isAnime === (kind === "anime"),
  ).length;

  const options: { value: FollowingView; label: string; icon: typeof IconPlayerPlay }[] =
    kind === "movie"
      ? [
          { value: "now", label: t`To watch`, icon: IconListCheck },
          { value: "next", label: t`Upcoming releases`, icon: IconCalendarEvent },
        ]
      : [
          { value: "now", label: t`Watching now`, icon: IconPlayerPlay },
          { value: "next", label: t`Next episodes`, icon: IconCalendarEvent },
        ];

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label={t`Sections`}
        className="border-border/60 bg-card/70 flex max-w-xl gap-1 rounded-2xl border p-1"
      >
        {options.map(({ value, label, icon: Icon }) => {
          const active = value === view;
          return (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() =>
                void navigate({
                  search: (prev) => ({ ...prev, view: value === "next" ? "next" : undefined }),
                  replace: true,
                })
              }
              className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-[0.9375rem] font-semibold transition-colors focus-visible:ring-primary/50 focus-visible:ring-2 focus-visible:outline-none ${
                active
                  ? "bg-primary text-primary-foreground shadow-primary/30 shadow-[0_6px_20px_-8px]"
                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
              }`}
            >
              <Icon aria-hidden={true} className="size-4.5" />
              {label}
              {value === "now" && inProgress > 0 && kind !== "movie" && (
                <span className="font-mono text-xs tabular-nums opacity-75">{inProgress}</span>
              )}
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {view === "next" ? (
          <ComingUp kind={kind} />
        ) : kind === "movie" ? (
          <MoviesToWatch />
        ) : (
          <WatchingNow kind={kind} />
        )}
      </div>

      {/* Everything else you track (finished, paused…) with filters */}
      <Link
        to="/library"
        search={kind === "movie" ? { type: "movie" } : { type: "tv" }}
        className="border-border/60 hover:border-primary/40 hover:bg-card/50 text-muted-foreground hover:text-foreground flex items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-sm transition-colors"
      >
        <Trans>Your whole library, with filters</Trans>
        <IconArrowRight aria-hidden={true} className="size-4 rtl:rotate-180" />
      </Link>
    </div>
  );
}
