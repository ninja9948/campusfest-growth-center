import { createFileRoute } from "@tanstack/react-router";
import { UsersRound } from "lucide-react";

import { FunnelChart } from "@/components/dashboard/funnel-chart";
import { EmptyState } from "@/components/empty-state";
import { DemoBadge, PageHeader, PageShell } from "@/components/page-header";
import { SectionCard } from "@/components/section-card";
import { formatCount, formatPercent } from "@/data/format";
import { useGrowthData } from "@/data/growth-repository";

export const Route = createFileRoute("/audience")({
  head: () => ({
    meta: [
      { title: "Audience — RISA Growth Center" },
      { name: "description", content: "Audience funnel for CampusFest 2025: planned reach, registrations, attendees and drop-off at each stage." },
      { property: "og:title", content: "Audience — RISA Growth Center" },
      { property: "og:description", content: "Audience funnel for CampusFest 2025: planned reach, registrations, attendees and drop-off at each stage." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Audience,
});

function Audience() {
  const { snapshot, metrics } = useGrowthData();
  const { plan } = snapshot;

  const stages = [
    {
      label: "Reached, not registered",
      value: plan.uniqueReach - plan.registrations,
      note: `${formatPercent(1 - metrics.registrationRate)} of reach`,
    },
    {
      label: "Registered",
      value: plan.registrations,
      note: `${formatPercent(metrics.registrationRate)} of reach`,
    },
    {
      label: "Registered, not attending",
      value: plan.registrations - plan.actualUniqueAttendees,
      note: `${formatPercent(1 - metrics.showUpRate)} of registrations`,
    },
    {
      label: "Attending",
      value: plan.actualUniqueAttendees,
      note: `${formatPercent(metrics.showUpRate)} of registrations`,
    },
  ];

  return (
    <PageShell>
      <PageHeader
        eyebrow="People"
        title="Audience"
        description="How the planned audience moves from reach to attendance."
      >
        <DemoBadge />
      </PageHeader>

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stages.map((stage) => (
          <div key={stage.label} className="rounded-xl border bg-card p-5 shadow-card">
            <dt className="text-sm text-muted-foreground">{stage.label}</dt>
            <dd className="mt-2 font-display text-2xl font-semibold tabular-nums">
              {formatCount(stage.value)}
            </dd>
            <p className="mt-1 text-xs text-muted-foreground">{stage.note} · base plan</p>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <SectionCard title="Attendee funnel" description="Reach → Registrations → Actual Attendees">
          <FunnelChart />
        </SectionCard>
        <SectionCard title="Audience segments" description="Colleges, year of study and source">
          <EmptyState icon={UsersRound} title="No audience data connected yet">
            Segment breakdowns will appear here once registration records are connected. No
            segment figures are shown in this demo.
          </EmptyState>
        </SectionCard>
      </div>
    </PageShell>
  );
}
