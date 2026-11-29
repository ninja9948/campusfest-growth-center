import { ArrowDown } from "lucide-react";

import { formatCount, formatPercent } from "@/data/format";
import { useGrowthData } from "@/data/growth-repository";

const stageStyles = [
  { width: "100%", className: "bg-chart-3 text-primary-foreground" },
  { width: "80%", className: "bg-chart-2 text-info-foreground" },
  { width: "62%", className: "bg-chart-1 text-primary-foreground" },
] as const;

export function FunnelChart() {
  const { snapshot, metrics } = useGrowthData();
  const { plan } = snapshot;

  const stages = [
    { label: "Unique Reach", value: plan.uniqueReach, conversion: null },
    {
      label: "Registrations",
      value: plan.registrations,
      conversion: `${formatPercent(metrics.registrationRate)} registration rate`,
    },
    {
      label: "Actual Attendees",
      value: plan.actualUniqueAttendees,
      conversion: `${formatPercent(metrics.showUpRate)} show-up rate`,
    },
  ];

  return (
    <div>
      <ol className="flex flex-col items-center">
        {stages.map((stage, index) => {
          const style = stageStyles[index] ?? stageStyles[0];
          return (
            <li key={stage.label} className="flex w-full flex-col items-center">
              {stage.conversion && (
                <p className="flex items-center gap-1.5 py-2 text-xs font-medium text-muted-foreground">
                  <ArrowDown className="size-3.5" />
                  {stage.conversion}
                </p>
              )}
              <div
                className={`flex min-w-[13.5rem] items-center justify-between gap-3 rounded-lg px-4 py-3.5 ${style.className}`}
                style={{ width: style.width }}
              >
                <span className="whitespace-nowrap text-sm font-medium">{stage.label}</span>
                <span className="font-display text-lg font-semibold tabular-nums">
                  {formatCount(stage.value)}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        Base plan. Bar widths show the stage order, not exact proportions.
      </p>
    </div>
  );
}
