import { Trans, useLingui } from "@lingui/react/macro";
import { IconMapPin } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { orpc } from "@/lib/orpc/client";

/** Server-wide country for "Where to watch": which services have a title, and links to it. */
export function WatchRegionSection() {
  const { t } = useLingui();
  const queryClient = useQueryClient();
  const { data, isPending: isLoading } = useQuery(orpc.admin.settings.get.queryOptions());
  const { mutate, isPending } = useMutation(
    orpc.admin.settings.update.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.admin.settings.get.key() });
        toast.success(t`Country saved`, {
          description: t`Where to watch is updating in the background; other titles update when opened.`,
        });
      },
      onError: () => toast.error(t`Failed to save the country`),
    }),
  );

  if (isLoading) {
    return (
      <CardContent>
        <Skeleton className="h-12 w-full" />
      </CardContent>
    );
  }

  const current = data?.metadata.region ?? "US";
  const options: { value: string; label: string }[] = [
    { value: "PE", label: t`Peru` },
    { value: "MX", label: t`Mexico` },
    { value: "AR", label: t`Argentina` },
    { value: "CL", label: t`Chile` },
    { value: "CO", label: t`Colombia` },
    { value: "ES", label: t`Spain` },
    { value: "US", label: t`United States` },
  ];
  if (!options.some((option) => option.value === current)) {
    options.push({ value: current, label: current });
  }

  return (
    <CardContent className="space-y-3">
      <div className="flex items-start gap-3">
        <div className="bg-primary/10 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
          <IconMapPin aria-hidden={true} className="text-primary size-4" />
        </div>
        <div>
          <CardTitle>
            <Trans>Where to watch: country</Trans>
          </CardTitle>
          <CardDescription>
            <Trans>
              Which streaming services show up for each title, with a direct link to it on each
              service. Applies to every user.
            </Trans>
          </CardDescription>
        </div>
      </div>
      <ToggleGroup
        value={[current]}
        onValueChange={(values) => {
          const next = values.find((v) => v !== current);
          if (next && !isPending) mutate({ metadata: { region: next } });
        }}
        variant="outline"
        size="sm"
        disabled={isPending}
        className="flex-wrap"
      >
        {options.map((option) => (
          <ToggleGroupItem key={option.value} value={option.value}>
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </CardContent>
  );
}
