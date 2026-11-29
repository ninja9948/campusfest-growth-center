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

const config = {
  planned: { label: "Planned (illustrative split)", color: "var(--chart-4)" },
  toDate: { label: "To date (demo snapshot)", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function CampaignRegistrationsChart() {
  const { snapshot } = useGrowthData();
  const data = snapshot.campaigns.map((campaign) => ({
    name: campaign.shortName,
    planned: campaign.plannedRegistrations,
    toDate: campaign.demoRegistrationsToDate,
  }));

  return (
    <ChartContainer config={config} className="aspect-auto h-[300px] w-full">
      <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={4}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} interval={0} tick={{ fontSize: 11 }} />
        <YAxis tickLine={false} axisLine={false} width={52} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="planned" fill="var(--color-planned)" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
        <Bar dataKey="toDate" fill="var(--color-toDate)" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  );
}
