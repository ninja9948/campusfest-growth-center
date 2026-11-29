import { createFileRoute } from "@tanstack/react-router";

import { FunnelChart } from "@/components/dashboard/funnel-chart";
import {
  AttendanceTrendsChart,
  RegistrationTrendsChart,
} from "@/components/dashboard/trends-chart";
import { DemoBadge, PageHeader, PageShell } from "@/components/page-header";
import { Pill, ProgressBar, SectionCard } from "@/components/section-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCount, formatPercent } from "@/data/format";
import { useGrowthData } from "@/data/growth-repository";
import { ratio } from "@/data/metrics";

export const Route = createFileRoute("/audience")({
  head: () => ({
    meta: [
      { title: "Audience — RISA Growth Center" },
      {
        name: "description",
        content:
          "Audience funnel, Day 1 & Day 2 deduplicated unique attendance, and Bengaluru segment breakdowns for CampusFest 2025.",
      },
      { property: "og:title", content: "Audience — RISA Growth Center" },
      {
        property: "og:description",
        content:
          "Audience funnel, Day 1 & Day 2 deduplicated unique attendance, and Bengaluru segment breakdowns for CampusFest 2025.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AudiencePage,
});

function AudiencePage() {
  const { snapshot, metrics } = useGrowthData();
  const { collegePassports, crewPassGroups, pgOutreachGroups } = snapshot.demoStrategyDetails;

  const stages = [
    {
      label: "Reached, not registered",
      value: metrics.funnelDropOffReachToReg,
      note: `${formatPercent(1 - metrics.demoRegistrationConversionRate)} top-funnel drop-off`,
    },
    {
      label: "Registered (demo)",
      value: metrics.demoRegistrationsToDate,
      note: `${formatPercent(metrics.demoRegistrationConversionRate)} of ${formatCount(metrics.demoReachToDate)} reach`,
    },
    {
      label: "Registered, not checked in",
      value: metrics.funnelDropOffRegToAttendee,
      note: `${formatPercent(1 - metrics.demoShowUpRate)} attendance gap`,
    },
    {
      label: "Unique Attendees (Dedup.)",
      value: metrics.demoUniqueAttendeesToDate,
      note: `${formatPercent(metrics.demoShowUpRate)} show-up across Day 1 & 2`,
    },
  ];

  const totalCollegeRegs = collegePassports.reduce((s, r) => s + r.demoRegistrations, 0);
  const totalPgRegs = pgOutreachGroups.reduce((s, r) => s + r.demoRegistrations, 0);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Audience & Deduplication"
        title="Audience Funnel & Segments"
        description="Funnel conversion, Day 1 & Day 2 attendee deduplication, and Bengaluru acquisition segment breakdowns using synthetic demo figures."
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
            <p className="mt-1 text-xs text-muted-foreground">{stage.note}</p>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <SectionCard
          title="Live demo attendee funnel"
          description="Reach → Registrations → Deduplicated Unique Attendees"
          action={<Pill tone="warning">Demo snapshot</Pill>}
        >
          <FunnelChart mode="actual" />
        </SectionCard>

        <SectionCard
          title="Two-day attendee deduplication"
          description="Ensuring attendees who visit both festival days are counted once"
          action={<Pill tone="info">Consistent metric rule</Pill>}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">Day 1 Check-ins</p>
                <p className="mt-1 font-display text-xl font-semibold tabular-nums">
                  {formatCount(metrics.demoDay1Attendees)}
                </p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">Day 2 Check-ins</p>
                <p className="mt-1 font-display text-xl font-semibold tabular-nums">
                  {formatCount(metrics.demoDay2Attendees)}
                </p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">Both-Days Repeat</p>
                <p className="mt-1 font-display text-xl font-semibold tabular-nums">
                  {formatCount(metrics.demoBothDaysOverlap)}
                </p>
              </div>
              <div className="rounded-lg border border-primary/30 bg-primary-soft p-3">
                <p className="text-xs text-primary">Unique Attendees</p>
                <p className="mt-1 font-display text-xl font-semibold tabular-nums text-primary">
                  {formatCount(metrics.demoUniqueAttendeesToDate)}
                </p>
              </div>
            </div>

            <div className="rounded-lg border bg-muted/20 p-3.5 text-xs leading-relaxed text-muted-foreground">
              <p className="font-medium text-card-foreground">Deduplication formula</p>
              <p className="mt-1">
                <code>
                  Unique Attendees = Day 1 ({formatCount(metrics.demoDay1Attendees)}) + Day 2 (
                  {formatCount(metrics.demoDay2Attendees)}) − Repeat Both Days (
                  {formatCount(metrics.demoBothDaysOverlap)}) ={" "}
                  {formatCount(metrics.demoUniqueAttendeesToDate)}
                </code>
              </p>
              <p className="mt-1">
                Show-up rate ({formatPercent(metrics.demoShowUpRate)}) and Cost per Attendee (
                {formatCount(Math.round(metrics.demoCostPerAttendee))} INR) are derived from this
                deduplicated count.
              </p>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <SectionCard
          title="Registration pace over time"
          description="Cumulative demo registrations against active target trajectory"
          action={<Pill tone="warning">Demo series</Pill>}
        >
          <RegistrationTrendsChart />
        </SectionCard>
        <SectionCard
          title="Festival check-in & unique attendee build"
          description="Day 1 vs Day 2 check-ins and net unique attendees"
          action={<Pill tone="warning">Demo simulation</Pill>}
        >
          <AttendanceTrendsChart />
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <SectionCard
          title="College campus cohorts (Campus Passport League)"
          description="Registrations and attendance across Bengaluru partner colleges (demo)"
        >
          <div className="space-y-3">
            {collegePassports.map((college) => (
              <div key={college.id}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate font-medium text-card-foreground">
                    {college.collegeName}{" "}
                    <span className="text-xs text-muted-foreground">({college.code})</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {formatCount(college.demoRegistrations)} reg ·{" "}
                    {formatCount(college.demoAttendees)} att
                  </span>
                </div>
                <div className="mt-1.5">
                  <ProgressBar
                    label={`${college.collegeName} share`}
                    fraction={ratio(college.demoRegistrations, totalCollegeRegs)}
                    tone="primary"
                  />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="PG clusters & CrewPass segments"
          description="Cooperative PG outreach clusters (no PG competition) and CrewPass group sizes (demo)"
        >
          <div className="space-y-4">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Bengaluru PG clusters (cooperative outreach)
              </p>
              {pgOutreachGroups.map((pg) => (
                <div key={pg.id}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate font-medium text-card-foreground">
                      {pg.clusterArea}
                    </span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">
                      {formatCount(pg.demoRegistrations)} reg · {formatCount(pg.demoAttendees)} att
                    </span>
                  </div>
                  <div className="mt-1">
                    <ProgressBar
                      label={`${pg.clusterArea} share`}
                      fraction={ratio(pg.demoRegistrations, totalPgRegs)}
                      tone="info"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>CrewPass Tier</TableHead>
                    <TableHead className="text-right">Groups</TableHead>
                    <TableHead className="text-right">Regs</TableHead>
                    <TableHead className="text-right">Show-up</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {crewPassGroups.map((tier) => (
                    <TableRow key={tier.id}>
                      <TableCell className="font-medium">
                        {tier.referralCode} ({tier.crewSize}p)
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{tier.groupsCount}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCount(tier.demoRegistrations)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {formatPercent(ratio(tier.demoAttendees, tier.demoRegistrations))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </SectionCard>
      </div>
    </PageShell>
  );
}
