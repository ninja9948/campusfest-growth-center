import { createFileRoute } from "@tanstack/react-router";

import { BudgetChart } from "@/components/dashboard/budget-chart";
import { CampaignRegistrationsChart } from "@/components/dashboard/campaign-registrations-chart";
import { CampaignTable } from "@/components/dashboard/campaign-table";
import { DemoBadge, PageHeader, PageShell } from "@/components/page-header";
import { Pill, SectionCard } from "@/components/section-card";
import { formatINR } from "@/data/format";
import { useGrowthData } from "@/data/growth-repository";

export const Route = createFileRoute("/campaigns")({
  head: () => ({
    meta: [
      { title: "Campaigns — RISA Growth Center" },
      { name: "description", content: "The five CampusFest 2025 acquisition campaigns with planned budgets and demo registration progress." },
      { property: "og:title", content: "Campaigns — RISA Growth Center" },
      { property: "og:description", content: "The five CampusFest 2025 acquisition campaigns with planned budgets and demo registration progress." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Campaigns,
});

function Campaigns() {
  const { snapshot, metrics } = useGrowthData();

  const totals = [
    { label: "Campaigns", value: String(snapshot.campaigns.length) },
    { label: "Total budget", value: formatINR(metrics.totalBudget) },
    { label: "Committed", value: formatINR(metrics.committedBudget) },
    { label: "Conditional reserve", value: formatINR(metrics.reserveBudget) },
  ];

  return (
    <PageShell>
      <PageHeader
        eyebrow="Acquisition"
        title="Campaigns"
        description="Planned budgets and registration progress for each campaign."
      >
        <DemoBadge />
      </PageHeader>

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {totals.map((item) => (
          <div key={item.label} className="rounded-xl border bg-card p-5 shadow-card">
            <dt className="text-sm text-muted-foreground">{item.label}</dt>
            <dd className="mt-2 font-display text-2xl font-semibold tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>

      <SectionCard title="All campaigns" description="Budgets as planned; registrations are a demo snapshot">
        <CampaignTable detailed />
      </SectionCard>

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
    </PageShell>
  );
}
