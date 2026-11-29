import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { useGrowthData } from "@/data/growth-repository";
import {
  campaignCostPerAttendee,
  campaignCostPerRegistration,
  campaignShowUpRate,
} from "@/data/metrics";

const costConfig = {
  cpr: { label: "Cost / Registration (₹)", color: "var(--chart-2)" },
  cpa: { label: "Cost / Unique Attendee (₹)", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function CampaignComparisonChart() {
  const { snapshot } = useGrowthData();

  const data = snapshot.campaigns.map((campaign) => ({
    name: campaign.shortName,
    cpr: Math.round(campaignCostPerRegistration(campaign)),
    cpa: Math.round(campaignCostPerAttendee(campaign)),
    showUpPct: Math.round(campaignShowUpRate(campaign) * 100),
  }));

  return (
    <ChartContainer config={costConfig} className="aspect-auto h-[300px] w-full">
      <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={4}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="name"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          interval={0}
          tick={{ fontSize: 11 }}
        />
        <YAxis tickLine={false} axisLine={false} width={52} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar
          dataKey="cpr"
          fill="var(--color-cpr)"
          radius={[4, 4, 0, 0]}
          maxBarSize={28}
          isAnimationActive={false}
        />
        <Bar
          dataKey="cpa"
          fill="var(--color-cpa)"
          radius={[4, 4, 0, 0]}
          maxBarSize={28}
          isAnimationActive={false}
        />
      </BarChart>
    </ChartContainer>
  );
}
