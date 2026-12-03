import { Trans } from "@lingui/react/macro";
import { IconChevronRight } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";

import type { ExploreList } from "@/lib/explore-lists";

/** A row's heading; with `list`, both the heading and "See all" open the full list. */
export function RowHeading({
  heading,
  icon,
  list,
}: {
  heading: string;
  icon: React.ReactNode;
  list?: ExploreList;
}) {
  const title = (
    <h2 className="font-display text-2xl tracking-tight text-balance sm:text-[1.75rem]">
      {heading}
    </h2>
  );
  if (!list) {
    return (
      <div className="flex items-center gap-2">
        {icon}
        {title}
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between gap-3">
      <Link
        to="/explore"
        search={{ list }}
        className="group/heading hover:text-primary flex min-w-0 items-center gap-2 transition-colors"
      >
        {icon}
        {title}
        <IconChevronRight
          aria-hidden={true}
          className="text-muted-foreground group-hover/heading:text-primary size-5 shrink-0 transition-transform group-hover/heading:translate-x-0.5"
        />
      </Link>
      <Link
        to="/explore"
        search={{ list }}
        className="text-primary shrink-0 text-sm font-medium hover:underline"
      >
        <Trans>See all</Trans>
      </Link>
    </div>
  );
}
