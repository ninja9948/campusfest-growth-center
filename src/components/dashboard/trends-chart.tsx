import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { useGrowthData } from "@/data/growth-repository";

const regTrendConfig = {
  actual: { label: "Cumulative registrations (demo)", color: "var(--chart-1)" },
  target: { label: "Target pace", color: "var(--chart-4)" },
} satisfies ChartConfig;

const attendanceTrendConfig = {
  day1: { label: "Day 1 check-ins", color: "var(--chart-2)" },
  day2: { label: "Day 2 check-ins", color: "var(--chart-4)" },
  uniqueCumulative: { label: "Deduplicated unique attendees", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function RegistrationTrendsChart() {
  const { snapshot, metrics } = useGrowthData();

  const baselineRegs = snapshot.demoDailyTrends
    .filter((p) => p.phase === "pre-event")
    .at(-1)?.demoCumulativeRegistrations;

  // Scale the latest registration point dynamically if user updated campaign registrations.
  const scale =
    baselineRegs && baselineRegs > 0 ? metrics.demoRegistrationsToDate / baselineRegs : 1;

  const data = snapshot.demoDailyTrends.map((point) => ({
    date: point.date,
    actual: Math.round(point.demoCumulativeRegistrations * scale),
    target:
      snapshot.activeScenario === "stretch"
        ? Math.round(point.demoTargetCumulative * 1.25)
        : point.demoTargetCumulative,
  }));

  return (
    <ChartContainer config={regTrendConfig} className="aspect-auto h-[270px] w-full">
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tick={{ fontSize: 11 }}
        />
        <YAxis tickLine={false} axisLine={false} width={52} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Area
          type="monotone"
          dataKey="target"
          stroke="var(--color-target)"
          fill="var(--color-target)"
          fillOpacity={0.14}
          strokeWidth={2}
          strokeDasharray="4 4"
          isAnimationActive={false}
        />
        <Area
          type="monotone"
          dataKey="actual"
          stroke="var(--color-actual)"
          fill="var(--color-actual)"
          fillOpacity={0.22}
          strokeWidth={2}
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  );
}

export function AttendanceTrendsChart() {
  const { metrics } = useGrowthData();

  const data = [
    {
      stage: "Day 1",
      day1: metrics.demoDay1Attendees,
      day2: 0,
      uniqueCumulative: metrics.demoDay1Attendees,
    },
    {
      stage: "Day 2",
      day1: 0,
      day2: metrics.demoDay2Attendees,
      uniqueCumulative: metrics.demoUniqueAttendeesToDate,
    },
    {
      stage: "2-Day Unique",
      day1: metrics.demoDay1Attendees,
      day2: metrics.demoDay2Attendees,
      uniqueCumulative: metrics.demoUniqueAttendeesToDate,
    },
  ];

  return (
    <ChartContainer config={attendanceTrendConfig} className="aspect-auto h-[270px] w-full">
      <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={4}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="stage"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tick={{ fontSize: 11 }}
        />
        <YAxis tickLine={false} axisLine={false} width={52} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar
          dataKey="day1"
          fill="var(--color-day1)"
          radius={[4, 4, 0, 0]}
          maxBarSize={28}
          isAnimationActive={false}
        />
        <Bar
          dataKey="day2"
          fill="var(--color-day2)"
          radius={[4, 4, 0, 0]}
          maxBarSize={28}
          isAnimationActive={false}
        />
        <Bar
          dataKey="uniqueCumulative"
          fill="var(--color-uniqueCumulative)"
          radius={[4, 4, 0, 0]}
          maxBarSize={28}
          isAnimationActive={false}
        />
      </BarChart>
    </ChartContainer>
  );
}
