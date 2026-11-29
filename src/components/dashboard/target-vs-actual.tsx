import { ProgressBar } from "@/components/section-card";
import { formatCount, formatINR, formatPercent } from "@/data/format";
import { useGrowthData } from "@/data/growth-repository";
import { ratio } from "@/data/metrics";

export function TargetVsActual() {
  const { snapshot, metrics } = useGrowthData();
  const { plan, demoProgress } = snapshot;

  const rows: {
    label: string;
    target: number;
    actual: number | null;
    format: (value: number) => string;
    tone: "primary" | "info" | "warning";
  }[] = [
    {
      label: "Unique Reach",
      target: plan.uniqueReach,
      actual: demoProgress.uniqueReachToDate,
      format: formatCount,
      tone: "info",
    },
    {
      label: "Registrations",
      target: plan.registrations,
      actual: metrics.demoRegistrationsToDate,
      format: formatCount,
      tone: "primary",
    },
    {
      label: "Actual Unique Attendees",
      target: plan.actualUniqueAttendees,
      actual: demoProgress.attendeesToDate,
      format: formatCount,
      tone: "primary",
    },
    {
      label: "Budget used",
      target: metrics.totalBudget,
      actual: metrics.demoSpendToDate,
      format: formatINR,
      tone: "warning",
    },
  ];

  return (
    <div className="space-y-5">
      {rows.map((row) => (
        <div key={row.label}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="min-w-0 truncate text-sm font-medium text-card-foreground">{row.label}</p>
            <p className="shrink-0 text-sm tabular-nums text-muted-foreground">
              {row.actual === null ? (
                <span>Recorded on event day</span>
              ) : (
                <>
                  <span className="font-semibold text-card-foreground">
                    {row.format(row.actual)}
                  </span>{" "}
                  / {row.format(row.target)}
                </>
              )}
            </p>
          </div>
          <div className="mt-2">
            <ProgressBar
              label={`${row.label} against base target`}
              fraction={row.actual === null ? 0 : ratio(row.actual, row.target)}
              tone={row.tone}
            />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {row.actual === null
              ? `Base target ${row.format(row.target)}`
              : `${formatPercent(ratio(row.actual, row.target))} of base target`}
          </p>
        </div>
      ))}
      <p className="border-t pt-4 text-xs text-muted-foreground">
        "Actual" figures are a synthetic progress snapshot for demonstration, not real results.
      </p>
    </div>
  );
}
