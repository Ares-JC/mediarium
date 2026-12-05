import { Trans, useLingui } from "@lingui/react/macro";
import { IconCircleCheck, IconCircleX, IconLoader, IconPlugConnected } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { orpc } from "@/lib/orpc/client";

/**
 * Optional Sonarr connection: Sonarr numbers seasons as TheTVDB does, so shows in it can be
 * arranged "as on TVDB" (often the best order for anime) without a paid TVDB key.
 */
export function SonarrSection() {
  const { t } = useLingui();
  const queryClient = useQueryClient();
  const { data, isPending: isLoading } = useQuery(orpc.admin.sonarr.get.queryOptions());
  const [url, setUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  // The saved address fills the field when it arrives
  const [seenData, setSeenData] = useState(data);
  if (data !== seenData) {
    setSeenData(data);
    if (data) setUrl(data.url ?? "");
  }

  /** The server's reasons are in English; show the known ones in the app's language. */
  const errorMessage = (error?: string) => {
    if (error === "Sonarr didn't answer in time")
      return t`Sonarr didn't answer in time. Check the address (from Mediarium's container, use Sonarr's container name, e.g. http://sonarr:8989).`;
    if (error === "Sonarr rejected the API key") return t`Sonarr rejected the API key`;
    if (error === "Missing URL or API key") return t`Enter the address and the API key`;
    return error ?? t`Couldn't connect`;
  };

  const test = useMutation(
    orpc.admin.sonarr.test.mutationOptions({
      onSuccess: (res) => {
        const version = res.version ?? "";
        setResult(
          res.ok
            ? { ok: true, message: t`Connected to Sonarr ${version}` }
            : { ok: false, message: errorMessage(res.error) },
        );
      },
      onError: () => setResult({ ok: false, message: t`Couldn't connect` }),
    }),
  );

  const save = useMutation(
    orpc.admin.sonarr.update.mutationOptions({
      onSuccess: async (saved) => {
        setApiKey("");
        await queryClient.invalidateQueries({ queryKey: orpc.admin.sonarr.get.key() });
        toast.success(saved.url ? t`Sonarr connection saved` : t`Sonarr disconnected`);
      },
      onError: () => toast.error(t`Failed to save the Sonarr connection`),
    }),
  );

  if (isLoading) {
    return (
      <CardContent>
        <Skeleton className="h-32 w-full" />
      </CardContent>
    );
  }

  const connected = !!data?.url && data.hasApiKey;
  const busy = test.isPending || save.isPending;

  return (
    <CardContent className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="bg-primary/10 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
          <IconPlugConnected aria-hidden={true} className="text-primary size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <CardTitle className="flex items-center gap-2">
            Sonarr
            {connected && (
              <span className="bg-status-completed/15 text-status-completed rounded-md px-1.5 py-0.5 text-xs font-medium">
                <Trans>Connected</Trans>
              </span>
            )}
          </CardTitle>
          <CardDescription>
            <Trans>
              Optional. Lets shows that are in your Sonarr be arranged with TheTVDB's seasons (often
              the best order for anime), from "Group seasons by…" on the show's page.
            </Trans>
          </CardDescription>
        </div>
      </div>

      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setResult(null);
          save.mutate({ url, ...(apiKey.trim() ? { apiKey } : {}) });
        }}
      >
        <div className="grid gap-1.5">
          <Label htmlFor="sonarr-url">
            <Trans>Address</Trans>
          </Label>
          <Input
            id="sonarr-url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="http://192.168.1.10:8989"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="sonarr-key">
            <Trans>API key</Trans>
          </Label>
          <Input
            id="sonarr-key"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={
              data?.hasApiKey ? t`Saved (type to replace it)` : t`Sonarr → Settings → General`
            }
            autoComplete="off"
          />
        </div>

        {result && (
          <p
            className={`flex items-center gap-1.5 text-sm ${result.ok ? "text-status-completed" : "text-destructive"}`}
          >
            {result.ok ? (
              <IconCircleCheck aria-hidden={true} className="size-4" />
            ) : (
              <IconCircleX aria-hidden={true} className="size-4" />
            )}
            {result.message}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={busy || !url.trim()}
            onClick={() => {
              setResult(null);
              test.mutate({ url, ...(apiKey.trim() ? { apiKey } : {}) });
            }}
          >
            {test.isPending && <IconLoader aria-hidden={true} className="animate-spin" />}
            <Trans>Test</Trans>
          </Button>
          <Button type="submit" disabled={busy || (!url.trim() && !connected)}>
            {save.isPending && <IconLoader aria-hidden={true} className="animate-spin" />}
            <Trans>Save</Trans>
          </Button>
          {connected && (
            <Button
              type="button"
              variant="ghost"
              className="text-muted-foreground hover:text-destructive"
              disabled={busy}
              onClick={() => {
                setUrl("");
                setResult(null);
                save.mutate({ url: "" });
              }}
            >
              <Trans>Disconnect</Trans>
            </Button>
          )}
        </div>
      </form>
    </CardContent>
  );
}
