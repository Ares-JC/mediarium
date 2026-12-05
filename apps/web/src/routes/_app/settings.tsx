import { Trans, useLingui } from "@lingui/react/macro";
import {
  IconActivityHeartbeat,
  IconAlertTriangle,
  IconArrowLeft,
  IconChevronRight,
  IconDatabase,
  IconDatabaseExport,
  IconDeviceTv,
  IconFileImport,
  IconLogout,
  IconPalette,
  IconPlugConnected,
  IconRefresh,
  IconSearch,
  IconSettings,
  IconShieldLock,
  IconUser,
} from "@tabler/icons-react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { RouteError } from "@/components/route-error";
import { AccountSection } from "@/components/settings/account-section";
import { BackdropTrailerSection } from "@/components/settings/backdrop-trailer-section";
import { BackupRestoreSection } from "@/components/settings/backup-restore-section";
import { BackupScheduleSection } from "@/components/settings/backup-schedule-section";
import { BackupSection } from "@/components/settings/backup-section";
import { CacheSection } from "@/components/settings/danger-section";
import { ImportsSection } from "@/components/settings/imports-section";
import { IntegrationsSection } from "@/components/settings/integrations-section";
import { LanguageSection } from "@/components/settings/language-section";
import { MdblistKeySection } from "@/components/settings/mdblist-key-section";
import { MetadataLanguageSection } from "@/components/settings/metadata-language-section";
import { RegistrationSection } from "@/components/settings/registration-section";
import { SonarrSection } from "@/components/settings/sonarr-section";
import { StreamingServicesSection } from "@/components/settings/streaming-services-section";
import { SystemHealthCards } from "@/components/settings/system-health-section";
import { TextSizeSection } from "@/components/settings/text-size-section";
import { UpdateCheckSection } from "@/components/settings/update-check-section";
import { WatchRegionSection } from "@/components/settings/watch-region-section";
import { YoutubeKeySection } from "@/components/settings/youtube-key-section";
import { TmdbLogo } from "@/components/tmdb-logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useResetUserState } from "@/hooks/use-reset-user-state";
import { signOut } from "@/lib/auth/client";
import { orpc } from "@/lib/orpc/client";
import { cn } from "@/lib/utils";

const GITHUB_REPO = "Ares-JC/mediarium";

const SECTION_IDS = [
  "account",
  "streaming",
  "appearance",
  "integrations",
  "import",
  "status",
  "metadata",
  "sonarr",
  "access",
  "updates",
  "backups",
  "cache",
] as const;

export type SettingsSectionId = (typeof SECTION_IDS)[number];

function isSectionId(value: unknown): value is SettingsSectionId {
  return typeof value === "string" && (SECTION_IDS as readonly string[]).includes(value);
}

export const Route = createFileRoute("/_app/settings")({
  validateSearch: (search: Record<string, unknown>): { section?: SettingsSectionId } =>
    isSectionId(search.section) ? { section: search.section } : {},
  staleTime: 30_000,
  loader: async ({ context }) => {
    const promises: Promise<unknown>[] = [
      context.queryClient.ensureQueryData(orpc.account.integrations.list.queryOptions()),
      context.queryClient.ensureQueryData(orpc.system.status.queryOptions()),
      context.queryClient.ensureQueryData(orpc.discover.platforms.queryOptions()),
      context.queryClient.ensureQueryData(orpc.account.platforms.queryOptions()),
    ];
    const isAdmin = context.session.user.role === "admin";
    if (isAdmin) {
      promises.push(
        context.queryClient.ensureQueryData(orpc.admin.systemHealth.queryOptions()),
        context.queryClient.ensureQueryData(orpc.admin.backups.list.queryOptions()),
        context.queryClient.ensureQueryData(orpc.admin.backups.schedule.queryOptions()),
      );
    }
    await Promise.all(promises);
  },
  head: () => ({ meta: [{ title: "Settings — Mediarium" }] }),
  pendingComponent: SettingsSkeleton,
  errorComponent: RouteError,
  component: SettingsPage,
});

function SettingsSkeleton() {
  return (
    <div className="flex gap-8">
      <div className="hidden w-64 shrink-0 space-y-2 md:block">
        <Skeleton className="h-9 w-full rounded-lg" />
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-8 w-full rounded-lg" />
        ))}
      </div>
      <div className="min-w-0 flex-1 space-y-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    </div>
  );
}

type GroupId = "you" | "connections" | "server" | "maintenance";

interface SectionDef {
  id: SettingsSectionId;
  group: GroupId;
  icon: typeof IconUser;
  label: string;
  description: string;
  adminOnly?: boolean;
  danger?: boolean;
}

function AdminCard({ children }: { children: ReactNode }) {
  return <Card className="border-s-primary/30 border-s-2">{children}</Card>;
}

function useSections(isAdmin: boolean) {
  const { t } = useLingui();
  return useMemo(() => {
    const groups: Record<GroupId, string> = {
      you: t`You`,
      connections: t`Connections`,
      server: t`Server`,
      maintenance: t`Maintenance`,
    };
    const all: SectionDef[] = [
      {
        id: "account",
        group: "you",
        icon: IconUser,
        label: t`Profile`,
        description: t`Your name, photo, password and data export`,
      },
      {
        id: "streaming",
        group: "you",
        icon: IconDeviceTv,
        label: t`Streaming services`,
        description: t`The platforms you pay for, shown first on every title`,
      },
      {
        id: "appearance",
        group: "you",
        icon: IconPalette,
        label: t`Appearance`,
        description: t`Language, text size and the background trailer`,
      },
      {
        id: "integrations",
        group: "connections",
        icon: IconPlugConnected,
        label: t`Media servers`,
        description: t`Plex, Jellyfin, Emby, Sonarr and Radarr mark what you watch automatically`,
      },
      {
        id: "import",
        group: "connections",
        icon: IconFileImport,
        label: t`Import`,
        description: t`Bring your history from Trakt, Simkl or Letterboxd`,
      },
      {
        id: "status",
        group: "server",
        icon: IconActivityHeartbeat,
        label: t`System status`,
        description: t`Database, TMDB connection, background jobs and storage`,
        adminOnly: true,
      },
      {
        id: "metadata",
        group: "server",
        icon: IconDatabase,
        label: t`Metadata`,
        description: t`Information language, country, Latin trailers and scores from other sites`,
        adminOnly: true,
      },
      {
        id: "sonarr",
        group: "server",
        icon: IconPlugConnected,
        label: "Sonarr",
        description: t`Group anime seasons the way Sonarr does`,
        adminOnly: true,
      },
      {
        id: "access",
        group: "server",
        icon: IconShieldLock,
        label: t`Users and access`,
        description: t`Choose whether new people can create an account`,
        adminOnly: true,
      },
      {
        id: "updates",
        group: "server",
        icon: IconRefresh,
        label: t`Updates`,
        description: t`Check GitHub for new versions of Mediarium`,
        adminOnly: true,
      },
      {
        id: "backups",
        group: "maintenance",
        icon: IconDatabaseExport,
        label: t`Backups`,
        description: t`Database copies, automatic schedule and restore`,
        adminOnly: true,
      },
      {
        id: "cache",
        group: "maintenance",
        icon: IconAlertTriangle,
        label: t`Cache`,
        description: t`Free disk space by purging metadata and cached images`,
        adminOnly: true,
        danger: true,
      },
    ];
    return { groups, sections: all.filter((s) => isAdmin || !s.adminOnly) };
  }, [t, isAdmin]);
}

function SettingsPage() {
  const { session } = Route.useRouteContext();
  const { section: requested } = Route.useSearch();
  const isAdmin = session.user.role === "admin";
  const { groups, sections } = useSections(isAdmin);

  // A section the user can't open (an admin page for a normal user) falls back to the profile.
  const requestedDef = sections.find((s) => s.id === requested);
  const current = requestedDef ?? sections[0];
  // On phones, no section means "show the list"; on wider screens the list is always beside it.
  const showingSection = requestedDef != null;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [requested]);

  return (
    <div className="flex items-start gap-6 lg:gap-8">
      <aside
        className={cn(
          "w-full md:sticky md:top-20 md:block md:w-60 md:shrink-0 lg:w-64",
          showingSection && "hidden",
        )}
      >
        <SettingsSidebar groups={groups} sections={sections} current={current.id} />
      </aside>

      <section className={cn("min-w-0 flex-1", !showingSection && "hidden md:block")}>
        <SectionHeader def={current} groupLabel={groups[current.group]} />
        <div className="mt-5 space-y-2.5">
          <SectionContent id={current.id} session={session} />
        </div>
      </section>
    </div>
  );
}

function SettingsSidebar({
  groups,
  sections,
  current,
}: {
  groups: Record<GroupId, string>;
  sections: SectionDef[];
  current: SettingsSectionId;
}) {
  const { t } = useLingui();
  const [query, setQuery] = useState("");
  const q = query.trim().toLocaleLowerCase();
  const visible = q
    ? sections.filter((s) =>
        `${s.label} ${s.description} ${groups[s.group]}`.toLocaleLowerCase().includes(q),
      )
    : sections;
  const groupOrder: GroupId[] = ["you", "connections", "server", "maintenance"];

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 md:hidden">
        <IconSettings aria-hidden={true} className="text-primary size-5" />
        <h1 className="font-display text-3xl tracking-tight">
          <Trans>Settings</Trans>
        </h1>
      </div>

      <label className="border-border/60 bg-card/60 focus-within:border-primary/50 flex h-9 items-center gap-2 rounded-lg border px-3 transition-colors">
        <IconSearch aria-hidden={true} className="text-muted-foreground size-4 shrink-0" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t`Search settings`}
          aria-label={t`Search settings`}
          className="placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-sm outline-none"
        />
      </label>

      <nav className="space-y-5">
        {groupOrder.map((group) => {
          const items = visible.filter((s) => s.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group}>
              <div className="mb-1.5 flex items-center gap-2 px-2">
                <span className="text-muted-foreground text-[0.6875rem] font-medium tracking-wider uppercase">
                  {groups[group]}
                </span>
                <span className="bg-border/60 h-px flex-1" />
              </div>
              <ul className="space-y-0.5">
                {items.map((s) => {
                  const active = s.id === current;
                  return (
                    <li key={s.id}>
                      <Link
                        to="/settings"
                        search={{ section: s.id }}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group relative flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm transition-colors md:py-1.5",
                          "hover:bg-accent/60",
                          active && "md:bg-primary/10 md:text-foreground md:font-medium",
                        )}
                      >
                        {active && (
                          <span
                            aria-hidden={true}
                            className="bg-primary absolute inset-y-1.5 -start-2 hidden w-0.5 rounded-full md:block"
                          />
                        )}
                        <s.icon
                          aria-hidden={true}
                          className={cn(
                            "size-4 shrink-0",
                            s.danger
                              ? "text-destructive"
                              : active
                                ? "md:text-primary text-muted-foreground"
                                : "text-muted-foreground",
                          )}
                        />
                        <span className="min-w-0 flex-1 truncate">{s.label}</span>
                        <IconChevronRight
                          aria-hidden={true}
                          className="text-muted-foreground size-4 shrink-0 md:hidden"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        {visible.length === 0 && (
          <p className="text-muted-foreground px-2 text-sm">
            <Trans>No settings match your search</Trans>
          </p>
        )}
      </nav>

      <SidebarFooter />
    </div>
  );
}

function SidebarFooter() {
  const navigate = useNavigate();
  const resetUserState = useResetUserState();
  return (
    <div className="border-border/50 space-y-4 border-t pt-4">
      <Button
        variant="destructive"
        className="w-full justify-start"
        onClick={async () => {
          await signOut();
          await navigate({ to: "/" });
          resetUserState();
        }}
      >
        <IconLogout aria-hidden={true} />
        <Trans>Sign out</Trans>
      </Button>
      <div className="text-muted-foreground space-y-2 px-1 text-[0.6875rem] leading-relaxed">
        <p>
          <a
            href={`https://github.com/${GITHUB_REPO}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary/80 hover:text-primary font-medium transition-colors"
          >
            Mediarium
          </a>{" "}
          v{__APP_VERSION__}
          {__GIT_COMMIT_SHA__ && (
            <>
              {" "}
              (
              <a
                href={`https://github.com/${GITHUB_REPO}/commit/${__GIT_COMMIT_SHA__}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-primary font-mono transition-colors"
              >
                {__GIT_COMMIT_SHA__}
              </a>
              )
            </>
          )}
        </p>
        <a
          href="https://www.themoviedb.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block transition-opacity hover:opacity-70"
        >
          <TmdbLogo className="h-3" />
        </a>
        <p>
          <Trans>This product uses the TMDB API but is not endorsed or certified by TMDB.</Trans>
        </p>
      </div>
    </div>
  );
}

function SectionHeader({ def, groupLabel }: { def: SectionDef; groupLabel: string }) {
  const { t } = useLingui();
  return (
    <div className="border-border/60 from-card to-card/40 relative overflow-hidden rounded-xl border bg-gradient-to-br p-4 sm:p-5">
      <div
        aria-hidden={true}
        className="bg-primary/10 pointer-events-none absolute -end-16 -top-16 size-48 rounded-full blur-3xl"
      />
      <div className="relative flex items-start gap-3 sm:gap-4">
        <Link
          to="/settings"
          aria-label={t`Back to settings`}
          className="border-border/60 hover:bg-accent/60 flex size-10 shrink-0 items-center justify-center rounded-xl border transition-colors md:hidden"
        >
          <IconArrowLeft aria-hidden={true} className="size-4" />
        </Link>
        <div
          className={cn(
            "hidden size-11 shrink-0 items-center justify-center rounded-xl border md:flex",
            def.danger
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : "border-primary/30 bg-primary/10 text-primary",
          )}
        >
          <def.icon aria-hidden={true} className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-muted-foreground flex flex-wrap items-center gap-1 text-xs">
            <span>
              <Trans>Settings</Trans>
            </span>
            <IconChevronRight aria-hidden={true} className="size-3" />
            <span>{groupLabel}</span>
            {def.adminOnly && (
              <span className="bg-primary/10 text-primary ms-1.5 rounded-md px-1.5 py-0.5 text-[0.625rem] font-medium">
                <Trans>Admin only</Trans>
              </span>
            )}
          </div>
          <h1 className="font-display mt-0.5 text-2xl tracking-tight sm:text-3xl">{def.label}</h1>
          <p className="text-muted-foreground mt-1 text-sm text-pretty">{def.description}</p>
        </div>
      </div>
    </div>
  );
}

function SectionContent({
  id,
  session,
}: {
  id: SettingsSectionId;
  session: ReturnType<typeof Route.useRouteContext>["session"];
}) {
  switch (id) {
    case "account":
      return (
        <AccountSection
          user={{
            name: session.user.name,
            email: session.user.email,
            image: session.user.image || undefined,
            createdAt: new Date(session.user.createdAt).toISOString(),
            role: session.user.role ?? undefined,
          }}
        />
      );
    case "streaming":
      return <StreamingServicesSection />;
    case "appearance":
      return (
        <>
          <LanguageSection />
          <TextSizeSection />
          <BackdropTrailerSection />
        </>
      );
    case "integrations":
      return <IntegrationsSection />;
    case "import":
      return <ImportsSection />;
    case "status":
      return <SystemHealthCards />;
    case "metadata":
      return (
        <>
          <AdminCard>
            <MetadataLanguageSection />
          </AdminCard>
          <AdminCard>
            <WatchRegionSection />
          </AdminCard>
          <AdminCard>
            <YoutubeKeySection />
          </AdminCard>
          <AdminCard>
            <MdblistKeySection />
          </AdminCard>
        </>
      );
    case "sonarr":
      return (
        <AdminCard>
          <SonarrSection />
        </AdminCard>
      );
    case "access":
      return (
        <AdminCard>
          <RegistrationSection />
        </AdminCard>
      );
    case "updates":
      return (
        <AdminCard>
          <UpdateCheckSection />
        </AdminCard>
      );
    case "backups":
      return (
        <>
          <AdminCard>
            <BackupSection />
          </AdminCard>
          <AdminCard>
            <BackupScheduleSection />
          </AdminCard>
          <AdminCard>
            <BackupRestoreSection />
          </AdminCard>
        </>
      );
    case "cache":
      return (
        <AdminCard>
          <CacheSection />
        </AdminCard>
      );
  }
}
