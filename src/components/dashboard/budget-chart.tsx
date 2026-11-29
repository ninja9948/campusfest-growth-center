import { Cell, Pie, PieChart } from "recharts";

import { Pill, ProgressBar } from "@/components/section-card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatINR, formatPercent } from "@/data/format";
import { useGrowthData } from "@/data/growth-repository";
import { budgetUtilization } from "@/data/metrics";

const colorFor = (index: number) => `var(--chart-${(index % 5) + 1})`;

export function BudgetChart() {
  const { snapshot, metrics } = useGrowthData();
  const { campaigns } = snapshot;

  const config: ChartConfig = Object.fromEntries(
    campaigns.map((campaign, index) => [
      campaign.id,
      { label: campaign.name, color: colorFor(index) },
    ]),
  );
  const data = campaigns.map((campaign) => ({
    id: campaign.id,
    name: campaign.name,
    budget: campaign.plannedBudget,
  }));

  return (
    <div className="grid gap-6 md:grid-cols-[200px_minmax(0,1fr)] md:items-center xl:grid-cols-1 2xl:grid-cols-[200px_minmax(0,1fr)]">
      <div className="relative mx-auto w-full max-w-[200px]">
        <ChartContainer config={config} className="aspect-square w-full">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent nameKey="id" hideLabel />} />
            <Pie
              data={data}
              dataKey="budget"
              nameKey="id"
              innerRadius="62%"
              outerRadius="92%"
              paddingAngle={2}
              isAnimationActive={false}
              strokeWidth={0}
            >
              {data.map((entry, index) => (
                <Cell key={entry.id} fill={colorFor(index)} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-xs text-muted-foreground">Total budget</p>
          <p className="font-display text-lg font-semibold tabular-nums text-card-foreground">
            {formatINR(metrics.totalBudget)}
          </p>
        </div>
      </div>

      <ul className="space-y-4">
        {campaigns.map((campaign, index) => {
          const reserve = campaign.budgetType === "conditional-reserve";
          return (
            <li key={campaign.id}>
              <div className="flex items-center justify-between gap-3">
                <p className="flex min-w-0 items-center gap-2 text-sm font-medium text-card-foreground">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: colorFor(index) }}
                  />
                  <span className="truncate">{campaign.name}</span>
                </p>
                <p className="shrink-0 text-sm tabular-nums text-muted-foreground">
                  {formatINR(campaign.plannedBudget)}
                </p>
              </div>
              <div className="mt-2">
                <ProgressBar
                  label={`${campaign.name} budget used`}
                  fraction={budgetUtilization(campaign)}
                  tone={reserve ? "warning" : "primary"}
                />
              </div>
              <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {reserve && <Pill tone="warning">Conditional reserve</Pill>}
                {reserve && campaign.demoSpendToDate === 0
                  ? "Not released"
                  : `${formatINR(campaign.demoSpendToDate)} used · ${formatPercent(budgetUtilization(campaign))} (demo snapshot)`}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
