import { useLingui } from "@lingui/react/macro";
import {
  IconCompass,
  IconPlayerPlay,
  IconSearch,
  IconSettings,
  IconUser,
} from "@tabler/icons-react";
import { Link, useLocation } from "@tanstack/react-router";
import { useAtomValue, useSetAtom } from "jotai";
import { motion } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";

import { BackButton } from "@/components/back-button";
import { NavKindPill } from "@/components/discover/nav-kind-pill";
import { MediariumMark } from "@/components/mediarium-mark";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { commandPaletteOpenAtom } from "@/lib/atoms/command-palette";
import { navTitleTabsAtom } from "@/lib/atoms/title-tabs";

/** Horizontal inset (px) of the desktop indicator; 0 = the highlight covers the whole link. */
const DESKTOP_INDICATOR_INSET = 0;
/** Width of the glass bubble behind the active tab on phones (px). */
const MOBILE_INDICATOR_WIDTH = 64;

const springTransition = {
  type: "spring",
  stiffness: 380,
  damping: 30,
} as const;

// navLinks and mobileTabs moved inside components for LingUI

function isLinkActive(pathname: string, href: string) {
  return (
    pathname === href ||
    pathname.startsWith(`${href}/`) ||
    (href === "/discover" && pathname.startsWith("/explore")) ||
    // Following is home; the full library and the upcoming list open from it
    (href === "/following" &&
      (pathname === "/" || pathname === "/library" || pathname === "/upcoming")) ||
    // Settings and history open from the profile, so the Profile tab stays lit there
    (href === "/profile" &&
      (pathname === "/settings" ||
        pathname.startsWith("/settings/") ||
        pathname === "/history" ||
        pathname === "/year"))
  );
}

function measureDesktopIndicator(itemRect: DOMRect, containerRect: DOMRect) {
  return {
    left: itemRect.left - containerRect.left + DESKTOP_INDICATOR_INSET,
    width: itemRect.width - DESKTOP_INDICATOR_INSET * 2,
  };
}

function measureMobileIndicator(itemRect: DOMRect, containerRect: DOMRect) {
  const center = itemRect.left + itemRect.width / 2 - containerRect.left;
  return center - MOBILE_INDICATOR_WIDTH / 2;
}

/**
 * Tracks the active navigation item's position, recalculating on resize
 * and visibility changes across breakpoints.
 */
function useActiveIndicator<T>(
  activeIndex: number,
  containerRef: React.RefObject<HTMLElement | null>,
  itemRefs: React.MutableRefObject<(HTMLElement | null)[]>,
  measure: (itemRect: DOMRect, containerRect: DOMRect) => T,
): { value: T | null; instant: boolean } {
  const [state, setState] = useState<{ value: T | null; instant: boolean }>({
    value: null,
    instant: true,
  });

  useLayoutEffect(() => {
    const computeValue = (): T | null => {
      if (activeIndex === -1) return null;
      const item = itemRefs.current[activeIndex];
      const container = containerRef.current;
      if (item && container && container.offsetWidth > 0) {
        return measure(item.getBoundingClientRect(), container.getBoundingClientRect());
      }
      return null;
    };
    // Initial measurement is instant; subsequent activeIndex changes animate
    setState({ value: computeValue(), instant: true });
    // Use microtask to flip instant to false after the synchronous paint
    queueMicrotask(() => setState((prev) => (prev.instant ? { ...prev, instant: false } : prev)));
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => {
      setState({ value: computeValue(), instant: true });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [activeIndex, containerRef, itemRefs, measure]);

  return state;
}

// The user's name and picture used to show as an avatar on phones; Profile is in the bottom bar
export function NavBar(_props: {
  userName: string;
  userEmail: string;
  userImage?: string;
  userRole?: string;
}) {
  const { t } = useLingui();
  const { pathname, search } = useLocation();
  const backTarget =
    pathname.startsWith("/titles/") ||
    pathname.startsWith("/people/") ||
    pathname.startsWith("/keywords/")
      ? "back"
      : pathname === "/explore" && (search as { list?: string }).list
        ? "explore"
        : pathname === "/library" || pathname === "/upcoming"
          ? "following"
          : pathname === "/history" || pathname === "/year"
            ? "profile"
            : null;
  const setCommandPaletteOpen = useSetAtom(commandPaletteOpenAtom);
  // A title page scrolled past its Overview | Episodes buttons: they move up here, and the links
  // and Back fold into icons to make room
  const titleTabs = useAtomValue(navTitleTabsAtom);
  const compact = titleTabs != null;

  const navLinks = [
    { href: "/following", label: t`Following`, icon: IconPlayerPlay },
    { href: "/discover", label: t`Discover`, icon: IconCompass },
    { href: "/profile", label: t`Profile`, icon: IconUser },
  ] as const;

  const activeIndex = navLinks.findIndex((link) => isLinkActive(pathname, link.href));
  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const { value: indicator, instant: desktopInstant } = useActiveIndicator(
    activeIndex,
    navRef,
    linkRefs,
    measureDesktopIndicator,
  );

  return (
    // Liquid glass: a floating capsule over the page, which shows through it blurred, with a thin
    // light along its top edge
    <header className="pointer-events-none sticky top-0 z-50 pt-[calc(env(safe-area-inset-top)+0.5rem)] sm:pt-2.5">
      {/* A base under the capsule: solid at the very top, fading out below it, so pictures
          scrolling up don't show cut off above the bar and it doesn't look like it's floating */}
      <div
        aria-hidden={true}
        className="from-background via-background/85 absolute inset-x-0 top-0 h-[calc(100%+0.75rem)] bg-gradient-to-b to-transparent [mask-image:linear-gradient(to_bottom,black_60%,transparent)] backdrop-blur-md"
      />
      <div className="relative pr-[max(0.5rem,env(safe-area-inset-right))] pl-[max(0.5rem,env(safe-area-inset-left))] sm:pr-[max(0.75rem,env(safe-area-inset-right))] sm:pl-[max(0.75rem,env(safe-area-inset-left))]">
        <div className="bg-background/55 pointer-events-auto relative flex h-14 items-center justify-between gap-5 rounded-2xl px-2.5 shadow-[inset_0_1px_0_0_rgb(255_255_255/0.09),inset_0_-1px_0_0_rgb(255_255_255/0.03),0_10px_30px_-12px_rgb(0_0_0/0.7)] ring-1 ring-white/10 backdrop-blur-2xl backdrop-saturate-150 before:pointer-events-none before:absolute before:inset-0 before:rounded-2xl before:bg-gradient-to-b before:from-white/[0.07] before:to-transparent before:to-60% sm:gap-0 sm:px-3">
          <div className="flex items-center gap-3 sm:gap-6">
            {/* Detail pages: "Back" lives in the top bar, so it's always in view */}
            {backTarget && (
              <BackButton
                compact={true}
                iconOnly={compact}
                className={`-ms-1 h-9 px-2.5 ${compact ? "" : "sm:ps-3 sm:pe-4"}`}
                {...(backTarget === "explore"
                  ? { label: t`Discover`, to: "/discover" as const }
                  : backTarget === "following"
                    ? { label: t`Following`, to: "/following" as const }
                    : backTarget === "profile"
                      ? { label: t`Profile`, to: "/profile" as const }
                      : {})}
              />
            )}
            <Link
              to="/following"
              aria-label="Mediarium"
              className="text-primary hover:text-highlight shrink-0 transition-colors"
            >
              {/* Always there, also on phones; a bit smaller when a title's tabs share the bar */}
              <MediariumMark className={compact ? "size-6 sm:size-7" : "size-7"} />
            </Link>
            <nav
              ref={navRef}
              aria-label={t`Primary`}
              className="relative hidden items-center gap-1 sm:flex"
            >
              {navLinks.map((link, i) => {
                const isActive = isLinkActive(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    ref={(el) => {
                      linkRefs.current[i] = el;
                    }}
                    to={link.href}
                    aria-current={isActive ? "page" : undefined}
                    aria-label={compact ? link.label : undefined}
                    title={compact ? link.label : undefined}
                    className={`focus-visible:ring-primary/40 relative z-10 inline-flex h-9 items-center gap-2 rounded-lg text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none ${
                      compact ? "px-2.5" : "px-2.5 lg:px-3.5 lg:text-[0.9375rem]"
                    } ${
                      isActive
                        ? "text-primary"
                        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                    }`}
                  >
                    <link.icon
                      aria-hidden={true}
                      className={compact ? "size-[1.125rem]" : "hidden size-4 lg:block"}
                    />
                    {!compact && link.label}
                  </Link>
                );
              })}
              {indicator && (
                <motion.div
                  className="border-primary/40 bg-primary/10 shadow-primary/40 absolute inset-y-0 rounded-lg border shadow-[0_0_14px_-4px]"
                  initial={false}
                  animate={{ left: indicator.left, width: indicator.width }}
                  transition={desktopInstant ? { duration: 0 } : springTransition}
                />
              )}
            </nav>
            {/* The page's type pills, once they scroll out of view */}
            <NavKindPill />
          </div>

          {/* A title's Overview | Episodes, once they scroll out of view: centered in the bar,
            leaving Back on the left and settings/profile on the right */}
          {titleTabs && (
            <div className="absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
              <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                {titleTabs.render()}
              </div>
            </div>
          )}

          <div className="flex flex-1 items-center justify-end gap-2 sm:flex-none sm:gap-1">
            {/* Search: just the magnifier (⌘K still opens it). On phones it steps aside when a
              title's tabs need the room (the bottom bar has Search too) */}
            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    onClick={() => setCommandPaletteOpen(true)}
                    aria-label={t`Search`}
                    aria-keyshortcuts="Meta+K"
                    className={`border-border/50 bg-card/50 text-muted-foreground hover:border-primary/30 hover:bg-card hover:text-foreground size-10 items-center justify-center rounded-full border transition-colors sm:flex sm:size-9 sm:rounded-lg ${
                      compact ? "hidden" : "flex"
                    }`}
                  />
                }
              >
                <IconSearch aria-hidden={true} className="size-5 sm:size-4" />
              </TooltipTrigger>
              <TooltipContent side="bottom">{t`Search`} · ⌘K</TooltipContent>
            </Tooltip>
            {/* Settings, right next to search (phone and computer) */}
            <Link
              to="/settings"
              aria-label={t`Settings`}
              aria-current={pathname.startsWith("/settings") ? "page" : undefined}
              className={`border-border/50 bg-card/50 hover:border-primary/30 hover:bg-card flex size-10 items-center justify-center rounded-full border transition-colors sm:ms-1 sm:size-9 sm:rounded-lg ${
                pathname.startsWith("/settings")
                  ? "text-primary"
                  : "text-foreground sm:text-muted-foreground"
              }`}
            >
              <IconSettings aria-hidden={true} className="size-5 sm:size-4" />
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}

export function MobileTabBar() {
  const { t } = useLingui();
  const { pathname } = useLocation();
  const setCommandPaletteOpen = useSetAtom(commandPaletteOpenAtom);

  // Search is a button (it opens the search window), the others are pages
  const mobileTabs = [
    { href: "/following", label: t`Following`, icon: IconPlayerPlay },
    { href: "/discover", label: t`Discover`, icon: IconCompass },
    { href: null, label: t`Search`, icon: IconSearch },
    { href: "/profile", label: t`Profile`, icon: IconUser },
  ] as const;

  const activeIndex = mobileTabs.findIndex(
    (tab) => tab.href != null && isLinkActive(pathname, tab.href),
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const { value: indicatorLeft, instant: mobileInstant } = useActiveIndicator(
    activeIndex,
    containerRef,
    tabRefs,
    measureMobileIndicator,
  );

  return (
    // Liquid glass: a floating capsule above the bottom edge; the page shows through it blurred
    <nav
      aria-label={t`Primary`}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-[max(0.75rem,env(safe-area-inset-left))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:hidden"
    >
      <div
        ref={containerRef}
        className="bg-background/50 pointer-events-auto relative flex h-16 items-stretch rounded-[1.75rem] px-1 shadow-[inset_0_1px_0_0_rgb(255_255_255/0.1),inset_0_-1px_0_0_rgb(255_255_255/0.03),0_12px_32px_-10px_rgb(0_0_0/0.75)] ring-1 ring-white/10 backdrop-blur-2xl backdrop-saturate-150 before:pointer-events-none before:absolute before:inset-0 before:rounded-[1.75rem] before:bg-gradient-to-b before:from-white/[0.08] before:to-transparent before:to-60%"
      >
        {mobileTabs.map((tab, i) => {
          const Icon = tab.icon;
          if (tab.href == null) {
            return (
              <button
                key="search"
                type="button"
                onClick={() => setCommandPaletteOpen(true)}
                className="focus-visible:text-foreground relative z-10 flex flex-1 flex-col items-center justify-center gap-0.5 focus-visible:outline-none"
              >
                <Icon aria-hidden={true} className="text-muted-foreground size-5" />
                <span className="text-muted-foreground text-[0.6875rem] font-medium">
                  {tab.label}
                </span>
              </button>
            );
          }
          const isActive = isLinkActive(pathname, tab.href);
          return (
            <Link
              key={tab.href}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              to={tab.href}
              aria-current={isActive ? "page" : undefined}
              className="focus-visible:text-foreground relative z-10 flex flex-1 flex-col items-center justify-center gap-0.5 focus-visible:outline-none"
            >
              <Icon className={`size-5 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
              <span
                className={`text-[0.6875rem] font-medium ${isActive ? "text-primary" : "text-muted-foreground"}`}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
        {/* A glass bubble that glides behind the active tab */}
        {indicatorLeft !== null && (
          <motion.div
            className="bg-primary/15 ring-primary/30 absolute inset-y-1.5 w-16 rounded-[1.375rem] shadow-[inset_0_1px_0_0_rgb(255_255_255/0.12)] ring-1"
            initial={false}
            animate={{ left: indicatorLeft }}
            transition={mobileInstant ? { duration: 0 } : springTransition}
          />
        )}
      </div>
    </nav>
  );
}
