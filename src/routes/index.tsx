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
  Wallet,
  Users,
} from "lucide-react";

import { BudgetChart } from "@/components/dashboard/budget-chart";
import { CampaignRegistrationsChart } from "@/components/dashboard/campaign-registrations-chart";
import { CampaignTable } from "@/components/dashboard/campaign-table";
import { FunnelChart } from "@/components/dashboard/funnel-chart";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { TargetVsActual } from "@/components/dashboard/target-vs-actual";
import { DemoBadge, PageShell } from "@/components/page-header";
import { Pill, SectionCard } from "@/components/section-card";
import { formatCount, formatINR, formatPercent } from "@/data/format";
import { useGrowthData } from "@/data/growth-repository";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview — RISA Growth Center" },
      { name: "description", content: "CampusFest 2025 growth overview: reach, registrations, attendance, campaign performance and budget, shown with demo data." },
      { property: "og:title", content: "Overview — RISA Growth Center" },
      { property: "og:description", content: "CampusFest 2025 growth overview: reach, registrations, attendance, campaign performance and budget, shown with demo data." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Overview,
});

function Overview() {
  const { snapshot, metrics } = useGrowthData();
  const { event, plan } = snapshot;

  const kpis = [
    { label: "Unique Reach", value: formatCount(plan.uniqueReach), hint: "Base target", icon: Radio },
    { label: "Registrations", value: formatCount(plan.registrations), hint: "Base target", icon: UserPlus },
    {
      label: "Actual Unique Attendees",
      value: formatCount(plan.actualUniqueAttendees),
      hint: "Base target",
      icon: UserCheck,
    },
    {
      label: "Registration Rate",
      value: formatPercent(metrics.registrationRate),
      hint: "Registrations ÷ reach",
      icon: Percent,
    },
    {
      label: "Show-up Rate",
      value: formatPercent(metrics.showUpRate),
      hint: "Attendees ÷ registrations",
      icon: Users,
    },
    {
      label: "Total Budget",
      value: formatINR(metrics.totalBudget),
      hint: `Includes ${formatINR(metrics.reserveBudget)} conditional reserve`,
      icon: Wallet,
    },
    {
      label: "Cost per Registration",
      value: formatINR(metrics.costPerRegistration),
      hint: "Budget ÷ registrations",
      icon: Ticket,
    },
    {
      label: "Cost per Attendee",
      value: formatINR(metrics.costPerAttendee),
      hint: "Budget ÷ attendees",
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
            {event.city}
          </p>
        </div>
        <DemoBadge />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.label} {...kpi} />
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <SectionCard title="Attendee funnel" description="Reach → Registrations → Actual Attendees">
          <FunnelChart />
        </SectionCard>
        <SectionCard
          title="Base target vs actual"
          description="Progress against the base plan"
          action={<Pill tone="warning">Demo snapshot</Pill>}
        >
          <TargetVsActual />
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <SectionCard
          title="Registrations by campaign"
          description="Planned split against registrations to date"
          action={<Pill tone="warning">Demo snapshot</Pill>}
        >
          <CampaignRegistrationsChart />
        </SectionCard>
        <SectionCard
          title="Budget allocation and utilization"
          description="Planned budget per campaign and how much is used"
          action={<Pill tone="warning">Demo snapshot</Pill>}
        >
          <BudgetChart />
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <SectionCard
          title="Campaigns"
          description="Five acquisition campaigns and their planned budgets"
          action={
            <Link
              to="/campaigns"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              View all
              <ArrowRight className="size-4" />
            </Link>
          }
        >
          <CampaignTable />
        </SectionCard>
        <SectionCard
          title="Recent campaign activity"
          description="Sample entries for demonstration"
        >
          <RecentActivity />
        </SectionCard>
      </div>
    </PageShell>
  );
}
