import { ArrowDown } from "lucide-react";

import { formatCount, formatPercent } from "@/data/format";
import { useGrowthData } from "@/data/growth-repository";

const stageStyles = [
  { width: "100%", className: "bg-chart-3 text-primary-foreground" },
  { width: "78%", className: "bg-chart-2 text-info-foreground" },
  { width: "58%", className: "bg-chart-1 text-primary-foreground" },
] as const;

export function FunnelChart({ mode = "actual" }: { mode?: "actual" | "plan" }) {
  const { metrics } = useGrowthData();

  const isActual = mode === "actual";
  const reach = isActual ? metrics.demoReachToDate : metrics.activeTargetReach;
  const registrations = isActual
    ? metrics.demoRegistrationsToDate
    : metrics.activeTargetRegistrations;
  const attendees = isActual ? metrics.demoUniqueAttendeesToDate : metrics.activeTargetAttendees;
  const regRate = isActual
    ? metrics.demoRegistrationConversionRate
    : metrics.activeTargetRegistrationRate;
  const showRate = isActual ? metrics.demoShowUpRate : metrics.activeTargetShowUpRate;

  const stages = [
    { label: "Unique Reach", value: reach, conversion: null },
    {
      label: "Registrations",
      value: registrations,
      conversion: `${formatPercent(regRate)} registration conversion (${formatCount(Math.max(0, reach - registrations))} drop-off)`,
    },
    {
      label: "Unique Attendees (Deduplicated)",
      value: attendees,
      conversion: `${formatPercent(showRate)} show-up rate (${formatCount(Math.max(0, registrations - attendees))} not checked in)`,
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
                <p className="flex items-center gap-1.5 py-2 text-center text-xs font-medium text-muted-foreground">
                  <ArrowDown className="size-3.5 shrink-0" />
                  <span>{stage.conversion}</span>
                </p>
              )}
              <div
                className={`flex min-w-[14rem] items-center justify-between gap-3 rounded-lg px-4 py-3.5 ${style.className}`}
                style={{ width: style.width }}
              >
                <span className="truncate text-sm font-medium">{stage.label}</span>
                <span className="font-display text-lg font-semibold tabular-nums">
                  {formatCount(stage.value)}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        {isActual
          ? `Demo snapshot · Day 1 (${formatCount(metrics.demoDay1Attendees)}) + Day 2 (${formatCount(metrics.demoDay2Attendees)}) − Repeat (${formatCount(metrics.demoBothDaysOverlap)}) = ${formatCount(metrics.demoUniqueAttendeesToDate)} unique`
          : `Active target plan (${formatPercent(metrics.activeTargetRegistrationRate)} reg · ${formatPercent(metrics.activeTargetShowUpRate)} show-up)`}
      </p>
    </div>
  );
}
