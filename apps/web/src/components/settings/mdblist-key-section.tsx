import { Trans, useLingui } from "@lingui/react/macro";
import { IconCircleCheck, IconExternalLink, IconStarHalfFilled } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { orpc } from "@/lib/orpc/client";

const PREFERENCES_URL = "https://mdblist.com/preferences/";

/**
 * The server's MDBList key (optional): with it, title pages show IMDb, Rotten Tomatoes
 * (critics and audience) and Metacritic scores beside TMDB's. Checked before saving; never shown
 * whole again.
 */
export function MdblistKeySection() {
  const { t } = useLingui();
  const queryClient = useQueryClient();
  const [key, setKey] = useState("");
  const { data, isPending: isLoading } = useQuery(orpc.admin.settings.get.queryOptions());

  const refresh = () => queryClient.invalidateQueries({ queryKey: orpc.admin.settings.get.key() });
  const { mutateAsync: test, isPending: testing } = useMutation(
    orpc.admin.settings.testMdblist.mutationOptions(),
  );
  const { mutate: save, isPending: saving } = useMutation(
    orpc.admin.settings.update.mutationOptions({
      onSuccess: async (_, input) => {
        await refresh();
        await queryClient.invalidateQueries({ queryKey: orpc.titles.ratings.key() });
        setKey("");
        toast.success(input.mdblist?.apiKey ? t`MDBList key saved` : t`MDBList key removed`);
      },
      onError: () => toast.error(t`Failed to save the MDBList key`),
    }),
  );

  async function checkAndSave() {
    const candidate = key.trim();
    if (!candidate) return;
    const result = await test({ apiKey: candidate }).catch(() => null);
    if (!result?.ok) {
      toast.error(t`MDBList didn't accept this key`, {
        description: result?.reason ?? undefined,
      });
      return;
    }
    save({ mdblist: { apiKey: candidate } });
  }

  if (isLoading) {
    return (
      <CardContent>
        <Skeleton className="h-12 w-full" />
      </CardContent>
    );
  }
  const status = data?.mdblist;
  const last4 = status?.last4 ?? "";

  return (
    <CardContent className="space-y-3">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10">
          <IconStarHalfFilled aria-hidden={true} className="size-4 text-amber-400" />
        </div>
        <div>
          <CardTitle>
            <Trans>Rotten Tomatoes and Metacritic scores (MDBList)</Trans>
          </CardTitle>
          <CardDescription>
            <Trans>
              Optional. IMDb and AniList scores already show without anything to set up. With a free
              MDBList key, every title also shows Rotten Tomatoes (critics and audience) and
              Metacritic. Each title is looked up at most once a week; the free key allows 1,000
              lookups a day.
            </Trans>
          </CardDescription>
        </div>
      </div>

      {status?.configured && (
        <p className="text-status-completed flex items-center gap-2 text-sm">
          <IconCircleCheck aria-hidden={true} className="size-4" />
          {status.source === "env"
            ? t`Key set in the server's environment (••••${last4})`
            : t`Key saved (••••${last4})`}
        </p>
      )}

      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          void checkAndSave();
        }}
      >
        <Input
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder={
            status?.configured ? t`Paste a new key to replace it` : t`Paste your MDBList key`
          }
          aria-label={t`MDBList key`}
          className="sm:flex-1"
        />
        <div className="flex gap-2">
          <Button type="submit" disabled={!key.trim() || testing || saving}>
            {testing ? t`Checking…` : t`Check and save`}
          </Button>
          {status?.source === "settings" && (
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => save({ mdblist: { apiKey: null } })}
            >
              {t`Remove`}
            </Button>
          )}
        </div>
      </form>

      <details className="text-muted-foreground text-sm">
        <summary className="hover:text-foreground cursor-pointer">
          <Trans>How to get a key (free, 1 minute)</Trans>
        </summary>
        <ol className="mt-2 list-decimal space-y-1 ps-5">
          <li>
            <Trans>Sign in at mdblist.com (you can use your Trakt account).</Trans>
          </li>
          <li>
            <Trans>Open Preferences and find "API Access".</Trans>{" "}
            <a
              href={PREFERENCES_URL}
              target="_blank"
              rel="noreferrer"
              className="text-primary inline-flex items-center gap-1 hover:underline"
            >
              <Trans>Open</Trans>
              <IconExternalLink aria-hidden={true} className="size-3.5" />
            </a>
          </li>
          <li>
            <Trans>Copy your API key and paste it here.</Trans>
          </li>
        </ol>
      </details>
    </CardContent>
  );
}
