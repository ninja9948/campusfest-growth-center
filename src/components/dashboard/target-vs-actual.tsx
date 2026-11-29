import { ProgressBar } from "@/components/section-card";
import { formatCount, formatINR, formatPercent } from "@/data/format";
import { useGrowthData } from "@/data/growth-repository";
import { ratio } from "@/data/metrics";

export function TargetVsActual() {
  const { snapshot, metrics } = useGrowthData();
  const scenarioLabel = snapshot.activeScenario === "stretch" ? "stretch target" : "base target";

  const rows: {
    label: string;
    target: number;
    actual: number;
    format: (value: number) => string;
    tone: "primary" | "info" | "warning";
    note?: string;
  }[] = [
    {
      label: "Unique Reach",
      target: metrics.activeTargetReach,
      actual: metrics.demoReachToDate,
      format: formatCount,
      tone: "info",
    },
    {
      label: "Registrations",
      target: metrics.activeTargetRegistrations,
      actual: metrics.demoRegistrationsToDate,
      format: formatCount,
      tone: "primary",
    },
    {
      label: "Actual Unique Attendees (Day 1 + Day 2 dedup.)",
      target: metrics.activeTargetAttendees,
      actual: metrics.demoUniqueAttendeesToDate,
      format: formatCount,
      tone: "primary",
      note: `${formatCount(metrics.demoDay1Attendees)} Day 1 · ${formatCount(metrics.demoDay2Attendees)} Day 2 · ${formatCount(metrics.demoBothDaysOverlap)} both days`,
    },
    {
      label: "Campaign Spend vs Budget",
      target: metrics.activeTargetBudget,
      actual: metrics.demoSpendToDate,
      format: formatINR,
      tone: "warning",
      note: `${formatINR(metrics.committedBudget)} committed · ${formatINR(metrics.reserveBudget)} EasyRide conditional reserve`,
    },
  ];

  return (
    <div className="space-y-5">
      {rows.map((row) => (
        <div key={row.label}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="min-w-0 truncate text-sm font-medium text-card-foreground">{row.label}</p>
            <p className="shrink-0 text-sm tabular-nums text-muted-foreground">
              <span className="font-semibold text-card-foreground">{row.format(row.actual)}</span> /{" "}
              {row.format(row.target)}
            </p>
          </div>
          <div className="mt-2">
            <ProgressBar
              label={`${row.label} against ${scenarioLabel}`}
              fraction={ratio(row.actual, row.target)}
              tone={row.tone}
            />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {formatPercent(ratio(row.actual, row.target))} of {scenarioLabel}
            {row.note ? ` · ${row.note}` : ""}
          </p>
        </div>
      ))}
      <p className="border-t pt-4 text-xs text-muted-foreground">
        Actual figures update automatically when campaign reach, registrations, attendance, or spend
        change. All figures are synthetic demo data.
      </p>
    </div>
  );
}
