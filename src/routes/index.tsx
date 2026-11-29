import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  IndianRupee,
  MapPin,
  Percent,
  Radio,
  Ticket,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";

import { BudgetChart } from "@/components/dashboard/budget-chart";
import { CampaignComparisonChart } from "@/components/dashboard/campaign-comparison-chart";
import { CampaignRegistrationsChart } from "@/components/dashboard/campaign-registrations-chart";
import { CampaignTable } from "@/components/dashboard/campaign-table";
import { FunnelChart } from "@/components/dashboard/funnel-chart";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { TargetVsActual } from "@/components/dashboard/target-vs-actual";
import {
  AttendanceTrendsChart,
  RegistrationTrendsChart,
} from "@/components/dashboard/trends-chart";
import { DemoBadge, PageShell } from "@/components/page-header";
import { Pill, SectionCard } from "@/components/section-card";
import { Button } from "@/components/ui/button";
import { formatCount, formatINR, formatPercent } from "@/data/format";
import { growthActions, useGrowthData } from "@/data/growth-repository";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview — RISA Growth Center" },
      {
        name: "description",
        content:
          "CampusFest 2025 growth overview: reach, registrations, deduplicated attendance, campaign performance, trends, and budget.",
      },
      { property: "og:title", content: "Overview — RISA Growth Center" },
      {
        property: "og:description",
        content:
          "CampusFest 2025 growth overview: reach, registrations, deduplicated attendance, campaign performance, trends, and budget.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Overview,
});

function Overview() {
  const { snapshot, metrics } = useGrowthData();
  const { event, activeScenario } = snapshot;

  const kpis = [
    {
      label: "Total Reach (demo)",
      value: formatCount(metrics.demoReachToDate),
      hint: `${formatPercent(metrics.reachAchievement)} of ${formatCount(metrics.activeTargetReach)} ${activeScenario} target`,
      icon: Radio,
    },
    {
      label: "Total Registrations (demo)",
      value: formatCount(metrics.demoRegistrationsToDate),
      hint: `${formatPercent(metrics.registrationAchievement)} of ${formatCount(metrics.activeTargetRegistrations)} target`,
      icon: UserPlus,
    },
    {
      label: "Actual Unique Attendees (demo)",
      value: formatCount(metrics.demoUniqueAttendeesToDate),
      hint: `Day 1 (${formatCount(metrics.demoDay1Attendees)}) + Day 2 (${formatCount(metrics.demoDay2Attendees)}) dedup.`,
      icon: UserCheck,
    },
    {
      label: "Registration Conversion",
      value: formatPercent(metrics.demoRegistrationConversionRate),
      hint: `Target ${formatPercent(metrics.activeTargetRegistrationRate)} · ${formatCount(metrics.demoRegistrationsToDate)} ÷ ${formatCount(metrics.demoReachToDate)}`,
      icon: Percent,
    },
    {
      label: "Show-up Rate",
      value: formatPercent(metrics.demoShowUpRate),
      hint: `Target ${formatPercent(metrics.activeTargetShowUpRate)} · Unique attendees ÷ regs`,
      icon: Users,
    },
    {
      label: "Total Campaign Spend (demo)",
      value: formatINR(metrics.demoSpendToDate),
      hint: `of ${formatINR(metrics.activeTargetBudget)} budget (${formatINR(metrics.reserveBudget)} reserve)`,
      icon: Wallet,
    },
    {
      label: "Cost per Registration",
      value: formatINR(metrics.demoCostPerRegistration),
      hint: `Plan benchmark ${formatINR(metrics.activeTargetCostPerRegistration)}`,
      icon: Ticket,
    },
    {
      label: "Cost per Unique Attendee",
      value: formatINR(metrics.demoCostPerAttendee),
      hint: `Plan benchmark ${formatINR(metrics.activeTargetCostPerAttendee)}`,
      icon: IndianRupee,
    },
  ];

  return (
    <PageShell>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {event.productName}
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-foreground">{event.eventName}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-4 shrink-0" />
            {event.city} · Attendee Growth Command Center
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-lg border bg-card p-1 shadow-card"
            role="group"
            aria-label="Planning scenario"
          >
            <Button
              type="button"
              size="sm"
              variant={activeScenario === "base" ? "default" : "ghost"}
              onClick={() => growthActions.setScenario("base")}
              className="h-7 px-3 text-xs"
            >
              Base Case (8k / 6k)
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeScenario === "stretch" ? "default" : "ghost"}
              onClick={() => growthActions.setScenario("stretch")}
              className="h-7 px-3 text-xs"
            >
              Stretch Case (10k / 8k)
            </Button>
          </div>
          <DemoBadge />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.label} {...kpi} />
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <SectionCard
          title="Registration & attendance funnel"
          description="Reach → Registrations → Deduplicated Unique Attendees"
          action={<Pill tone="warning">Demo snapshot</Pill>}
        >
          <FunnelChart mode="actual" />
        </SectionCard>
        <SectionCard
          title={`Target vs actual (${activeScenario === "stretch" ? "Stretch Case" : "Base Case"})`}
          description="Live progress derived from active campaigns and deduplicated check-ins"
          action={
            <Pill tone="info">{formatPercent(metrics.attendeeAchievement)} attendee goal</Pill>
          }
        >
          <TargetVsActual />
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <SectionCard
          title="Registration trends over time"
          description="Cumulative demo registrations vs scenario target pace"
          action={<Pill tone="warning">Demo series</Pill>}
        >
          <RegistrationTrendsChart />
        </SectionCard>
        <SectionCard
          title="Attendance trends (Day 1 & Day 2 deduplicated)"
          description="Daily check-ins vs deduplicated unique attendees"
          action={<Pill tone="warning">Demo simulation</Pill>}
        >
          <AttendanceTrendsChart />
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <SectionCard
          title="Campaign registrations vs plan"
          description="Planned registration split against demo registrations to date"
          action={<Pill tone="warning">Demo snapshot</Pill>}
        >
          <CampaignRegistrationsChart />
        </SectionCard>
        <SectionCard
          title="Campaign unit economics comparison"
          description="Cost per registration (CPR) vs Cost per unique attendee (CPA) in ₹"
          action={<Pill tone="warning">Demo snapshot</Pill>}
        >
          <CampaignComparisonChart />
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <SectionCard
          title="Budget allocation and utilization"
          description="Committed budgets vs CampusFest EasyRide conditional reserve"
          action={<Pill tone="warning">Demo snapshot</Pill>}
        >
          <BudgetChart />
        </SectionCard>
        <SectionCard
          title="Recent growth activity"
          description="Persisted updates, budget shifts, and task changes"
        >
          <RecentActivity />
        </SectionCard>
      </div>

      <SectionCard
        title="Campaign performance summary"
        description="Five approved strategies with budgets, spend, CPR/CPA, and deduplicated attendance"
        action={
          <Link
            to="/campaigns"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            Manage campaigns &amp; tasks
            <ArrowRight className="size-4" />
          </Link>
        }
      >
        <CampaignTable detailed />
      </SectionCard>
    </PageShell>
  );
}
