import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { PageHeader, PageShell } from "@/components/page-header";
import { Pill, SectionCard } from "@/components/section-card";
import { formatCount, formatINR } from "@/data/format";
import { useGrowthData } from "@/data/growth-repository";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — RISA Growth Center" },
      { name: "description", content: "Workspace settings for RISA Growth Center: event details, base targets and data connections." },
      { property: "og:title", content: "Settings — RISA Growth Center" },
      { property: "og:description", content: "Workspace settings for RISA Growth Center: event details, base targets and data connections." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-right text-sm font-medium tabular-nums text-card-foreground">{children}</dd>
    </div>
  );
}

function SettingsPage() {
  const { snapshot, metrics, source } = useGrowthData();
  const { event, plan } = snapshot;

  return (
    <PageShell>
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Event details and connections. Editing is not available in this version."
      />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <SectionCard title="Event" description="Shown across the workspace">
          <dl className="divide-y">
            <Row label="Workspace">{event.productName}</Row>
            <Row label="Event">{event.eventName}</Row>
            <Row label="City">{event.city}</Row>
          </dl>
        </SectionCard>

        <SectionCard title="Base targets" description="Planning assumptions behind every figure">
          <dl className="divide-y">
            <Row label="Unique reach">{formatCount(plan.uniqueReach)}</Row>
            <Row label="Registrations">{formatCount(plan.registrations)}</Row>
            <Row label="Actual unique attendees">{formatCount(plan.actualUniqueAttendees)}</Row>
            <Row label="Total budget">{formatINR(metrics.totalBudget)}</Row>
          </dl>
        </SectionCard>

        <SectionCard title="Connections" description="Where the workspace gets its information">
          <dl className="divide-y">
            <Row label="Data source">
              <Pill tone="warning">{source === "demo" ? "Demo data" : "Live data"}</Pill>
            </Row>
            <Row label="Database">
              <Pill>Not connected</Pill>
            </Row>
            <Row label="AI Growth Analyst">
              <Pill>Not connected</Pill>
            </Row>
          </dl>
          <p className="mt-4 border-t pt-4 text-xs text-muted-foreground">{event.dataNotice}</p>
        </SectionCard>
      </div>
    </PageShell>
  );
}
