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
import {
  campaignCostPerAttendee,
  campaignCostPerRegistration,
  campaignShowUpRate,
  campaignUniqueAttendees,
  registrationProgress,
} from "@/data/metrics";
import type { CampaignStatus } from "@/data/types";

const statusLabel: Record<
  CampaignStatus,
  { text: string; tone: "primary" | "info" | "warning" | "neutral" }
> = {
  active: { text: "Active", tone: "primary" },
  paused: { text: "Paused", tone: "neutral" },
  "conditional-hold": { text: "Conditional hold", tone: "warning" },
  completed: { text: "Completed", tone: "info" },
  draft: { text: "Draft", tone: "neutral" },
};

export function CampaignTable({ detailed = false }: { detailed?: boolean }) {
  const { snapshot, metrics } = useGrowthData();

  return (
    <div className="-mx-5 -my-5 overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-5">Campaign</TableHead>
            <TableHead>Status</TableHead>
            {detailed && <TableHead>Owner</TableHead>}
            <TableHead className="whitespace-nowrap text-right">Budget</TableHead>
            <TableHead className="whitespace-nowrap text-right">Spend (demo)</TableHead>
            {detailed && <TableHead className="text-right">CPR / CPA</TableHead>}
            <TableHead className="min-w-[200px] pr-5">
              Registrations &amp; Attendees (demo)
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {snapshot.campaigns.map((campaign, index) => {
            const reserve = campaign.budgetType === "conditional-reserve";
            const status = statusLabel[campaign.status];
            const uniqueAttendees = campaignUniqueAttendees(campaign);
            const cpr = campaignCostPerRegistration(campaign);
            const cpa = campaignCostPerAttendee(campaign);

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
                        <p className="mt-0.5 min-w-[220px] text-xs text-muted-foreground">
                          {campaign.channel} · {campaign.summary}
                        </p>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Pill tone={status.tone}>{status.text}</Pill>
                </TableCell>
                {detailed && (
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                    {campaign.owner}
                  </TableCell>
                )}
                <TableCell className="text-right font-medium tabular-nums">
                  {formatINR(campaign.plannedBudget)}
                </TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">
                  {formatINR(campaign.demoSpendToDate)}
                </TableCell>
                {detailed && (
                  <TableCell className="whitespace-nowrap text-right text-xs tabular-nums text-muted-foreground">
                    {campaign.demoSpendToDate > 0 ? (
                      <span>
                        {formatINR(cpr)} / {formatINR(cpa)}
                      </span>
                    ) : (
                      <span>—</span>
                    )}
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
                    <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
                      {campaign.demoRegistrationsToDate === 0 && reserve
                        ? `On hold · plan ${formatCount(campaign.plannedRegistrations)}`
                        : `${formatCount(campaign.demoRegistrationsToDate)}/${formatCount(campaign.plannedRegistrations)} reg · ${formatCount(uniqueAttendees)} att (${formatPercent(campaignShowUpRate(campaign))})`}
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {metrics.totalBudget > 0 && (
        <div className="border-t px-5 py-2.5 text-xs text-muted-foreground">
          Total planned budget: {formatINR(metrics.totalBudget)} (
          {formatINR(metrics.committedBudget)} committed + {formatINR(metrics.reserveBudget)}{" "}
          conditional reserve) · Spend to date: {formatINR(metrics.demoSpendToDate)}
        </div>
      )}
    </div>
  );
}
