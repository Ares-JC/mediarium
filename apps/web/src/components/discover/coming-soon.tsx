import { Trans, useLingui } from "@lingui/react/macro";
import { IconBolt, IconBook, IconBook2, IconCheck, IconDeviceGamepad2 } from "@tabler/icons-react";

import type { DiscoverKind } from "@/lib/discover-kinds";

type SoonKind = Exclude<DiscoverKind, "movie" | "tv" | "anime">;

/** The roadmap stage each type arrives in (see README). */
const STAGES: { kind: SoonKind; stage: number }[] = [
  { kind: "manga", stage: 3 },
  { kind: "comics", stage: 3 },
  { kind: "books", stage: 4 },
  { kind: "games", stage: 5 },
];

/** "Coming soon" panel for content types that are designed but not built yet. */
export function ComingSoon({ kind }: { kind: SoonKind }) {
  const { t } = useLingui();
  const info: Record<
    SoonKind,
    {
      title: string;
      pitch: string;
      points: string[];
      icon: React.ComponentType<{ className?: string }>;
    }
  > = {
    books: {
      title: t`Books in Mediarium`,
      pitch: t`Track what you read like your series: pages, series in order and what's next from your authors.`,
      points: [
        t`Progress by page and by series (1, 2, 2.5…)`,
        t`Titles in Latin American Spanish and English`,
        t`Connected to your BookOrbit library`,
      ],
      icon: IconBook2,
    },
    games: {
      title: t`Games in Mediarium`,
      pitch: t`Keep a log of what you play, what you finished and what's waiting in your backlog.`,
      points: [
        t`Playing, finished and backlog`,
        t`Hours played and platforms`,
        t`New releases and ratings`,
      ],
      icon: IconDeviceGamepad2,
    },
    comics: {
      title: t`Comics in Mediarium`,
      pitch: t`Follow your comic series issue by issue, with reading order and new issues.`,
      points: [
        t`Issue-by-issue progress`,
        t`Reading order for events and crossovers`,
        t`New issues of what you follow`,
      ],
      icon: IconBolt,
    },
    manga: {
      title: t`Manga in Mediarium`,
      pitch: t`Manga and manhwa with chapters and volumes, linked to the anime you already watch.`,
      points: [
        t`Progress by chapter and by volume`,
        t`Manga and manhwa`,
        t`Linked to its anime adaptation`,
      ],
      icon: IconBook,
    },
  };
  const { title, pitch, points, icon: Icon } = info[kind];
  const stage = STAGES.find((s) => s.kind === kind)?.stage;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <section className="border-border/60 from-primary/20 via-card/60 to-card/40 rounded-3xl border bg-gradient-to-b px-6 py-9 text-center">
        <div className="from-primary to-highlight shadow-primary/30 mx-auto flex size-20 items-center justify-center rounded-3xl bg-gradient-to-br shadow-xl">
          <Icon className="text-primary-foreground size-10" />
        </div>
        <p className="text-highlight mt-5 font-mono text-xs font-semibold tracking-[0.16em] uppercase">
          <Trans>Not here yet</Trans>
        </p>
        <h2 className="font-display mt-1.5 text-3xl tracking-tight text-balance">{title}</h2>
        <p className="text-muted-foreground mx-auto mt-3 max-w-md text-[0.9375rem] leading-relaxed text-pretty">
          {pitch}
        </p>
        <ul className="mx-auto mt-6 max-w-sm space-y-3 text-start">
          {points.map((point) => (
            <li key={point} className="flex items-start gap-3 text-sm">
              <span className="bg-primary/15 text-primary flex size-6 shrink-0 items-center justify-center rounded-lg">
                <IconCheck aria-hidden={true} className="size-4" />
              </span>
              <span className="pt-0.5">{point}</span>
            </li>
          ))}
        </ul>
      </section>

      {stage && (
        <p className="text-muted-foreground text-center text-sm">
          <Trans>Planned for stage {stage} of Mediarium.</Trans>
        </p>
      )}
    </div>
  );
}
