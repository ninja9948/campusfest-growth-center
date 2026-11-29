import { Pill, ProgressBar } from "@/components/section-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCount, formatINR, formatPercent } from "@/data/format";
import { useGrowthData } from "@/data/growth-repository";
import { registrationProgress } from "@/data/metrics";

export function CampaignTable({ detailed = false }: { detailed?: boolean }) {
  const { snapshot, metrics } = useGrowthData();

  return (
    <div className="-mx-5 -my-5 overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-5">Campaign</TableHead>
            {detailed && <TableHead>Channel</TableHead>}
            <TableHead className="whitespace-nowrap text-right">Planned budget</TableHead>
            {detailed && <TableHead className="text-right">Share</TableHead>}
            <TableHead className="min-w-[200px] pr-5">Registrations (demo)</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {snapshot.campaigns.map((campaign, index) => {
            const reserve = campaign.budgetType === "conditional-reserve";
            return (
              <TableRow key={campaign.id}>
                <TableCell className="pl-5">
                  <div className="flex items-center gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold tabular-nums text-muted-foreground">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-medium text-card-foreground">
                        <span className="whitespace-nowrap">{campaign.name}</span>
                        {reserve && <Pill tone="warning">Conditional reserve</Pill>}
                      </p>
                      {detailed && (
                        <p className="mt-0.5 min-w-[220px] text-sm text-muted-foreground">
                          {campaign.summary}
                        </p>
                      )}
                    </div>
                  </div>
                </TableCell>
                {detailed && (
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {campaign.channel}
                  </TableCell>
                )}
                <TableCell className="text-right font-medium tabular-nums">
                  {formatINR(campaign.plannedBudget)}
                </TableCell>
                {detailed && (
                  <TableCell className="text-right tabular-nums text-muted-foreground">
                    {formatPercent(campaign.plannedBudget / metrics.totalBudget)}
                  </TableCell>
                )}
                <TableCell className="pr-5">
                  <div className="flex items-center gap-3">
                    <div className="w-24 shrink-0">
                      <ProgressBar
                        label={`${campaign.name} registrations against plan`}
                        fraction={registrationProgress(campaign)}
                        tone={reserve ? "warning" : "primary"}
                      />
                    </div>
                    <span className="whitespace-nowrap text-sm tabular-nums text-muted-foreground">
                      {reserve
                        ? `On hold · plan ${formatCount(campaign.plannedRegistrations)}`
                        : `${formatCount(campaign.demoRegistrationsToDate)} / ${formatCount(campaign.plannedRegistrations)}`}
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
