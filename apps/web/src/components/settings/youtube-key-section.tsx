import { Trans, useLingui } from "@lingui/react/macro";
import { IconBrandYoutube, IconCircleCheck, IconExternalLink } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { orpc } from "@/lib/orpc/client";

const CONSOLE_URL = "https://console.cloud.google.com/apis/library/youtube.googleapis.com";

/**
 * The server's YouTube key (optional): with it, trailers missing a Latin American dub on TMDB are
 * looked up on YouTube. Checked before saving; never shown whole again.
 */
export function YoutubeKeySection() {
  const { t } = useLingui();
  const queryClient = useQueryClient();
  const [key, setKey] = useState("");
  const { data, isPending: isLoading } = useQuery(orpc.admin.settings.get.queryOptions());

  const refresh = () => queryClient.invalidateQueries({ queryKey: orpc.admin.settings.get.key() });
  const { mutateAsync: test, isPending: testing } = useMutation(
    orpc.admin.settings.testYoutube.mutationOptions(),
  );
  const { mutate: save, isPending: saving } = useMutation(
    orpc.admin.settings.update.mutationOptions({
      onSuccess: async (_, input) => {
        await refresh();
        setKey("");
        toast.success(input.youtube?.apiKey ? t`YouTube key saved` : t`YouTube key removed`, {
          description: input.youtube?.apiKey
            ? t`Trailers without a Latin dub will be looked up again when their titles open.`
            : undefined,
        });
      },
      onError: () => toast.error(t`Failed to save the YouTube key`),
    }),
  );

  async function checkAndSave() {
    const candidate = key.trim();
    if (!candidate) return;
    const result = await test({ apiKey: candidate }).catch(() => null);
    if (!result?.ok) {
      toast.error(t`YouTube didn't accept this key`, {
        description: result?.reason ?? t`Check that YouTube Data API v3 is enabled for it.`,
      });
      return;
    }
    save({ youtube: { apiKey: candidate } });
  }

  if (isLoading) {
    return (
      <CardContent>
        <Skeleton className="h-12 w-full" />
      </CardContent>
    );
  }
  const status = data?.youtube;
  const last4 = status?.last4 ?? "";

  return (
    <CardContent className="space-y-3">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-500/10">
          <IconBrandYoutube aria-hidden={true} className="size-4 text-red-400" />
        </div>
        <div>
          <CardTitle>
            <Trans>Latin American trailers (YouTube)</Trans>
          </CardTitle>
          <CardDescription>
            <Trans>
              Optional. When TMDB has no Latin American dub, Mediarium looks for it once per title
              in the official Latin channels on YouTube. Each server uses its own free key.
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
            status?.configured ? t`Paste a new key to replace it` : t`Paste your YouTube key`
          }
          aria-label={t`YouTube key`}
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
              onClick={() => save({ youtube: { apiKey: null } })}
            >
              {t`Remove`}
            </Button>
          )}
        </div>
      </form>

      <details className="text-muted-foreground text-sm">
        <summary className="hover:text-foreground cursor-pointer">
          <Trans>How to get a key (free, 3 minutes)</Trans>
        </summary>
        <ol className="mt-2 list-decimal space-y-1 ps-5">
          <li>
            <Trans>Open Google Cloud Console and create a project (for example "Mediarium").</Trans>
          </li>
          <li>
            <Trans>Enable "YouTube Data API v3" for that project.</Trans>{" "}
            <a
              href={CONSOLE_URL}
              target="_blank"
              rel="noreferrer"
              className="text-primary inline-flex items-center gap-1 hover:underline"
            >
              <Trans>Open</Trans>
              <IconExternalLink aria-hidden={true} className="size-3.5" />
            </a>
          </li>
          <li>
            <Trans>
              Go to Credentials, create an API key restricted to YouTube Data API v3, and paste it
              here.
            </Trans>
          </li>
        </ol>
      </details>
    </CardContent>
  );
}
