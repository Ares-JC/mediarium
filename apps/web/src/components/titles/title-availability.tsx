import { plural } from "@lingui/core/macro";
import { Trans, useLingui } from "@lingui/react/macro";
import { IconChevronRight, IconSettings, IconWorld } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSession } from "@/lib/auth/client";
import { orpc } from "@/lib/orpc/client";
import type { AvailabilityOffer } from "@mediarium/api/schemas";
import { i18n } from "@mediarium/i18n";

const MAX_VISIBLE = 4;

// offerLabels moved into component for LingUI

function ProviderBadge({
  name,
  logoPath,
  watchUrl,
}: {
  name: string;
  logoPath: string | null;
  watchUrl: string | null;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        {...(watchUrl
          ? {
              render: (
                <a href={watchUrl} target="_blank" rel="noopener noreferrer" aria-label={name} />
              ),
            }
          : {})}
        className={`border-border/30 bg-card flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border motion-safe:transition-transform motion-safe:hover:scale-105${watchUrl ? "" : "cursor-default"}`}
      >
        {logoPath ? (
          <img
            src={logoPath}
            alt={name}
            width={40}
            height={40}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-muted-foreground text-[0.5625rem] font-medium">
            {name.slice(0, 2)}
          </span>
        )}
      </TooltipTrigger>
      <TooltipContent className="bg-popover text-popover-foreground px-2 py-1 text-[0.6875rem] font-medium shadow-md [&>:last-child]:hidden">
        {name}
      </TooltipContent>
    </Tooltip>
  );
}

function OverflowProviderIcon({ offer }: { offer: AvailabilityOffer }) {
  return (
    <div className="border-border/20 bg-card flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-md border">
      {offer.logoPath ? (
        <img
          src={offer.logoPath}
          alt={offer.providerName}
          width={28}
          height={28}
          loading="lazy"
          decoding="async"
          className="h-7 w-7 object-cover"
        />
      ) : (
        <span className="text-muted-foreground text-[0.5rem] font-medium">
          {offer.providerName.slice(0, 2)}
        </span>
      )}
    </div>
  );
}

function OverflowBadge({ offers }: { offers: AvailabilityOffer[] }) {
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={0}
        closeDelay={300}
        className="border-border/30 bg-card text-muted-foreground flex h-10 w-10 cursor-default items-center justify-center rounded-lg border text-xs font-semibold motion-safe:transition-transform motion-safe:hover:scale-105"
      >
        +{offers.length}
      </PopoverTrigger>
      <PopoverContent className="divide-border/30 flex w-auto max-w-64 flex-col gap-0 divide-y p-0.5">
        {offers.map((offer) =>
          offer.watchUrl ? (
            <a
              key={offer.platformId}
              href={offer.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:bg-muted/50 flex items-center gap-2.5 px-2 py-1.5"
            >
              <OverflowProviderIcon offer={offer} />
              <span className="text-popover-foreground truncate text-xs">{offer.providerName}</span>
            </a>
          ) : (
            <div key={offer.platformId} className="flex items-center gap-2.5 px-2 py-1.5">
              <OverflowProviderIcon offer={offer} />
              <span className="text-popover-foreground truncate text-xs">{offer.providerName}</span>
            </div>
          ),
        )}
      </PopoverContent>
    </Popover>
  );
}

function OffersByType({
  offers,
  offerLabels,
}: {
  offers: AvailabilityOffer[];
  offerLabels: Record<string, string>;
}) {
  const byType: Record<string, AvailabilityOffer[]> = {};
  for (const offer of offers) {
    if (!byType[offer.offerType]) byType[offer.offerType] = [];
    byType[offer.offerType].push(offer);
  }
  // Subscription, then free, then buy or rent, with a thin line between groups
  const order = ["stream", "free", "purchase"];
  const groups = Object.entries(byType).sort(
    ([a], [b]) => ((order.indexOf(a) + 10) % 10) - ((order.indexOf(b) + 10) % 10),
  );

  return (
    <div className="[&>*+*]:border-border/40 flex flex-wrap gap-x-4 gap-y-3 [&>*+*]:border-s [&>*+*]:ps-4">
      {groups.map(([type, typeOffers]) => {
        const visible = typeOffers.slice(0, MAX_VISIBLE);
        const overflow = typeOffers.slice(MAX_VISIBLE);

        return (
          <div key={type} className="space-y-1.5">
            <span className="text-muted-foreground/60 text-[0.6875rem] font-medium tracking-wider uppercase">
              {offerLabels[type] ?? type}
            </span>
            <div className="flex gap-1.5">
              {visible.map((offer) => (
                <ProviderBadge
                  key={offer.platformId}
                  name={offer.providerName}
                  logoPath={offer.logoPath}
                  watchUrl={offer.watchUrl}
                />
              ))}
              {overflow.length > 0 && <OverflowBadge offers={overflow} />}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function regionName(code: string) {
  try {
    return new Intl.DisplayNames([i18n.locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** 🇵🇪 from "PE". */
function flag(code: string) {
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 127397 + c.charCodeAt(0)));
}

/** "Where to watch · Peru ⚙": the country it's for, and (admins) a shortcut to change it. */
function AvailabilityHeading({ region, children }: { region: string; children: ReactNode }) {
  const { t } = useLingui();
  const { data: session } = useSession();
  return (
    <div className="flex items-center gap-2">
      <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
        {children}
      </h2>
      <span className="text-muted-foreground/70 text-xs">
        · <span aria-hidden={true}>{flag(region)}</span> {regionName(region)}
      </span>
      {session?.user.role === "admin" && (
        <Link
          to="/settings"
          search={{ section: "metadata" }}
          aria-label={t`Change the country`}
          title={t`Change the country`}
          className="text-muted-foreground/60 hover:text-primary rounded-md p-0.5 transition-colors"
        >
          <IconSettings aria-hidden={true} className="size-3.5" />
        </Link>
      )}
    </div>
  );
}

/** Under the services: other countries (a window with each one's services) and the data credit. */
function AvailabilityFooter({ titleId }: { titleId: string }) {
  const { t } = useLingui();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-muted-foreground hover:text-primary inline-flex items-center gap-1 text-xs font-medium transition-colors"
      >
        <IconWorld aria-hidden={true} className="size-3.5" />
        {t`Other countries`}
        <IconChevronRight aria-hidden={true} className="size-3.5" />
      </button>
      <span className="text-muted-foreground/50 text-[0.6875rem]">
        <Trans>Data from JustWatch</Trans>
      </span>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[calc(100dvh-2.5rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
          {open && <CountriesList titleId={titleId} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CountriesList({ titleId }: { titleId: string }) {
  const { t } = useLingui();
  const { data, isPending } = useQuery(
    orpc.titles.availabilityCountries.queryOptions({ input: { id: titleId } }),
  );
  const regions = [...(data?.regions ?? [])].sort((a, b) =>
    regionName(a.region).localeCompare(regionName(b.region), i18n.locale),
  );
  const count = regions.length;
  const typeLabel: Record<string, string> = {
    stream: t`Subscription`,
    free: t`Free with ads`,
    purchase: t`Buy or Rent`,
  };
  return (
    <>
      <div className="border-border/50 border-b px-5 pe-12 pt-5 pb-3">
        <DialogTitle className="text-lg">{t`Where to watch in other countries`}</DialogTitle>
        {!isPending && (
          <p className="text-muted-foreground mt-0.5 text-sm">
            {plural(count, { one: "Available in # country", other: "Available in # countries" })}
          </p>
        )}
      </div>
      <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-3">
        {isPending ? (
          <p className="text-muted-foreground py-6 text-center text-sm">{t`Loading…`}</p>
        ) : (
          <ul className="divide-border/40 divide-y">
            {regions.map((r) => (
              <li key={r.region} className="space-y-2 py-3">
                <p className="text-sm font-medium">
                  <span aria-hidden={true}>{flag(r.region)}</span> {regionName(r.region)}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {r.providers.map((p) => (
                    <span
                      key={`${p.type}-${p.name}`}
                      title={`${p.name} · ${typeLabel[p.type]}`}
                      className={`border-border/40 bg-card size-8 overflow-hidden rounded-md border ${
                        p.type === "purchase" ? "opacity-60" : ""
                      }`}
                    >
                      {p.logoPath ? (
                        <img
                          src={p.logoPath}
                          alt={p.name}
                          loading="lazy"
                          className="size-full object-cover"
                        />
                      ) : (
                        <span className="text-muted-foreground flex size-full items-center justify-center text-[0.5rem]">
                          {p.name.slice(0, 2)}
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

export function TitleAvailability({
  availability,
  region,
  titleId,
}: {
  availability: AvailabilityOffer[];
  /** The country the services are for. */
  region?: string;
  titleId?: string;
}) {
  const { t } = useLingui();
  const offerLabels: Record<string, string> = {
    stream: t`Stream`,
    free: t`Free with ads`,
    purchase: t`Buy or Rent`,
  };

  if (availability.length === 0) {
    // Not in this country: still offer the other countries
    return titleId && region ? (
      <div className="space-y-2 pt-1">
        <AvailabilityHeading region={region}>
          <Trans>Where to Watch</Trans>
        </AvailabilityHeading>
        <p className="text-muted-foreground text-sm">{t`Not available here yet.`}</p>
        <AvailabilityFooter titleId={titleId} />
      </div>
    ) : null;
  }
  const footer = titleId ? <AvailabilityFooter titleId={titleId} /> : null;
  const heading = (label: ReactNode) =>
    region ? (
      <AvailabilityHeading region={region}>{label}</AvailabilityHeading>
    ) : (
      <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
        {label}
      </h2>
    );

  const userOffers = availability.filter((o) => o.isUserSubscribed);
  const otherOffers = availability.filter((o) => !o.isUserSubscribed);

  // If user has matching subscriptions, show split view
  if (userOffers.length > 0) {
    return (
      <div className="space-y-4 pt-1">
        <div className="space-y-2">
          {heading(<Trans>On your services</Trans>)}
          <OffersByType offers={userOffers} offerLabels={offerLabels} />
        </div>

        {otherOffers.length > 0 && (
          <div className="border-border/30 space-y-2 border-t pt-3">
            <h2 className="text-muted-foreground/60 text-[0.6875rem] font-medium tracking-wider uppercase">
              <Trans>Also available on</Trans>
            </h2>
            <div className="opacity-60">
              <OffersByType offers={otherOffers} offerLabels={offerLabels} />
            </div>
          </div>
        )}
        {footer}
      </div>
    );
  }

  // Default: single "Where to Watch" section
  return (
    <div className="space-y-2 pt-1">
      {heading(<Trans>Where to Watch</Trans>)}
      <OffersByType offers={availability} offerLabels={offerLabels} />
      {footer}
    </div>
  );
}
