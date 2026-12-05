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
import { useSetAtom } from "jotai";
import { useEffect, useRef } from "react";

import {
  type DiscoverKind,
  isMediaKind,
  setLastDiscoverKind,
  setLastFollowingKind,
} from "@/lib/discover-kinds";
import { kindPillAtom } from "@/lib/atoms/kind-pill";

type IconType = React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;

/** Every content type with its name and icon, in pill order. */
export function useKindPills(): { kind: DiscoverKind; label: string; icon: IconType }[] {
  const { t } = useLingui();
  return [
    { kind: "movie", label: t`Movies`, icon: IconMovie },
    { kind: "tv", label: t`Shows`, icon: IconDeviceTv },
    { kind: "anime", label: t`Anime`, icon: IconSparkles },
    { kind: "books", label: t`Books`, icon: IconBook2 },
    { kind: "games", label: t`Games`, icon: IconDeviceGamepad2 },
    { kind: "comics", label: t`Comics`, icon: IconBolt },
    { kind: "manga", label: t`Manga`, icon: IconBook },
  ];
}

export function rememberKind(page: "discover" | "following", kind: DiscoverKind) {
  (page === "discover" ? setLastDiscoverKind : setLastFollowingKind)(kind);
}

/**
 * The content-type selector at the top of Descubrir and Siguiendo (each remembers its own). The active pill is violet with its name;
 * on phones the others show only their icon (the names come back on wider screens). Types not
 * built yet carry a small "Soon" tag on computers.
 */
export function DiscoverPills({
  active,
  page = "discover",
}: {
  active: DiscoverKind;
  page?: "discover" | "following";
}) {
  const { t } = useLingui();
  const pills = useKindPills();
  const navRef = useRef<HTMLElement>(null);
  const setKindPill = useSetAtom(kindPillAtom);

  // Scrolled out of view (under the top bar): the top bar shows the type as a small pill.
  // An IntersectionObserver costs nothing while scrolling, unlike a scroll listener.
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const above = !entry.isIntersecting && entry.boundingClientRect.top < 80;
        setKindPill(above ? { page, kind: active } : null);
      },
      { rootMargin: "-72px 0px 0px 0px" },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      setKindPill(null);
    };
  }, [page, active, setKindPill]);

  return (
    <nav
      ref={navRef}
      aria-label={t`Content type`}
      className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
    >
      {pills.map(({ kind, label, icon: Icon }) => {
        const isActive = kind === active;
        const soon = !isMediaKind(kind);
        const linkProps = {
          onClick: () => rememberKind(page, kind),
          "aria-label": label,
          "aria-current": isActive ? ("page" as const) : undefined,
          className: `flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border text-[0.9375rem] transition-colors ${
            isActive
              ? "border-primary bg-primary text-primary-foreground px-4 font-semibold"
              : `border-border hover:border-primary/40 hover:text-foreground min-w-12 px-3 sm:px-4 ${
                  soon ? "text-muted-foreground/80" : "text-secondary-foreground"
                }`
          }`,
        };
        const content = (
          <>
            <Icon aria-hidden={true} className="size-5 shrink-0" />
            <span className={isActive ? "" : "hidden sm:inline"}>{label}</span>
            {soon && !isActive && (
              <span className="bg-highlight/15 text-highlight hidden rounded-md px-1.5 py-0.5 font-mono text-[0.5625rem] font-semibold tracking-wider uppercase lg:inline">
                {t`Soon`}
              </span>
            )}
          </>
        );
        return page === "discover" ? (
          <Link key={kind} to="/discover" search={{ type: kind }} {...linkProps}>
            {content}
          </Link>
        ) : (
          <Link key={kind} to="/following" search={{ type: kind }} {...linkProps}>
            {content}
          </Link>
        );
      })}
    </nav>
  );
}
