import { msg } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { createFileRoute, Navigate } from "@tanstack/react-router";

import { ComingSoon } from "@/components/discover/coming-soon";
import { DiscoverPills } from "@/components/discover/discover-pills";
import { ContinueWatchingSection } from "@/components/dashboard/continue-watching-section";
import { ComingUpPreview, FollowingLibrary } from "@/components/following/following-lists";
import { RouteError } from "@/components/route-error";
import {
  type DiscoverKind,
  isMediaKind,
  type MediaKind,
  parseDiscoverKind,
  useLastFollowingKind,
} from "@/lib/discover-kinds";
import { i18n } from "@mediarium/i18n";

/**
 * Siguiendo: what you're watching and what's coming for it, by content type. Discover is for
 * finding new things; this page is for yours. Replaces the Library and Upcoming tabs (both pages
 * are still there, linked from here).
 */
export const Route = createFileRoute("/_app/following")({
  validateSearch: (search: Record<string, unknown>): { type?: DiscoverKind } => {
    const type = parseDiscoverKind(search.type);
    return type ? { type } : {};
  },
  head: () => ({ meta: [{ title: `${i18n._(msg`Following`)} — Mediarium` }] }),
  errorComponent: RouteError,
  component: FollowingPage,
});

function FollowingPage() {
  const { type } = Route.useSearch();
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
        <FollowingKind key={type} kind={type} />
      ) : (
        <ComingSoon kind={type} />
      )}
    </div>
  );
}

/**
 * One type in Siguiendo, top to bottom: what you're in the middle of (Continue watching), what's
 * coming next for it, and then your whole library of that type.
 */
function FollowingKind({ kind }: { kind: MediaKind }) {
  return (
    <div className="space-y-10">
      <ContinueWatchingSection kind={kind} />
      <ComingUpPreview kind={kind} />
      <FollowingLibrary key={kind} kind={kind} />
    </div>
  );
}
