import { useLingui } from "@lingui/react/macro";
import {
  IconBolt,
  IconBook,
  IconBook2,
  IconDeviceGamepad2,
  IconDeviceTv,
  IconMovie,
  IconSparkles,
} from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";

import { type DiscoverKind, isMediaKind, setLastDiscoverKind } from "@/lib/discover-kinds";

type IconType = React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;

/**
 * The content-type selector at the top of Descubrir. The active pill is violet with its name;
 * on phones the others show only their icon (the names come back on wider screens). Types not
 * built yet carry a small "Soon" tag on computers.
 */
export function DiscoverPills({ active }: { active: DiscoverKind }) {
  const { t } = useLingui();
  const pills: { kind: DiscoverKind; label: string; icon: IconType }[] = [
    { kind: "movie", label: t`Movies`, icon: IconMovie },
    { kind: "tv", label: t`Shows`, icon: IconDeviceTv },
    { kind: "anime", label: t`Anime`, icon: IconSparkles },
    { kind: "books", label: t`Books`, icon: IconBook2 },
    { kind: "games", label: t`Games`, icon: IconDeviceGamepad2 },
    { kind: "comics", label: t`Comics`, icon: IconBolt },
    { kind: "manga", label: t`Manga`, icon: IconBook },
  ];

  return (
    <nav
      aria-label={t`Content type`}
      className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
    >
      {pills.map(({ kind, label, icon: Icon }) => {
        const isActive = kind === active;
        const soon = !isMediaKind(kind);
        return (
          <Link
            key={kind}
            to="/discover"
            search={{ type: kind }}
            onClick={() => setLastDiscoverKind(kind)}
            aria-label={label}
            aria-current={isActive ? "page" : undefined}
            className={`flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border text-[0.9375rem] transition-colors ${
              isActive
                ? "border-primary bg-primary text-primary-foreground px-4 font-semibold"
                : `border-border hover:border-primary/40 hover:text-foreground min-w-12 px-3 sm:px-4 ${
                    soon ? "text-muted-foreground/80" : "text-secondary-foreground"
                  }`
            }`}
          >
            <Icon aria-hidden={true} className="size-5 shrink-0" />
            <span className={isActive ? "" : "hidden sm:inline"}>{label}</span>
            {soon && !isActive && (
              <span className="bg-highlight/15 text-highlight hidden rounded-md px-1.5 py-0.5 font-mono text-[0.5625rem] font-semibold tracking-wider uppercase lg:inline">
                {t`Soon`}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
