import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Bus,
  CheckCircle2,
  ListTodo,
  Megaphone,
  Pencil,
  Plus,
  Radio,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";

import { BudgetChart } from "@/components/dashboard/budget-chart";
import { CampaignComparisonChart } from "@/components/dashboard/campaign-comparison-chart";
import { CampaignRegistrationsChart } from "@/components/dashboard/campaign-registrations-chart";
import { DemoBadge, PageHeader, PageShell } from "@/components/page-header";
import { Pill, ProgressBar, SectionCard } from "@/components/section-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { formatCount, formatINR, formatPercent } from "@/data/format";
import { growthActions, useGrowthData } from "@/data/growth-repository";
import {
  budgetUtilization,
  campaignCostPerAttendee,
  campaignCostPerRegistration,
  campaignShowUpRate,
  campaignUniqueAttendees,
  registrationProgress,
  routeOccupancy,
  routeTotalCapacity,
  routeTotalCost,
} from "@/data/metrics";
import type {
  BudgetType,
  Campaign,
  CampaignStatus,
  StrategyKey,
  TaskPriority,
  TaskStatus,
} from "@/data/types";

export const Route = createFileRoute("/campaigns")({
  head: () => ({
    meta: [
      { title: "Campaigns — RISA Growth Center" },
      {
        name: "description",
        content:
          "Manage CampusFest 2025 campaigns, budgets, targets, tasks, and the five approved attendee-growth strategies.",
      },
      { property: "og:title", content: "Campaigns — RISA Growth Center" },
      {
        property: "og:description",
        content:
          "Manage CampusFest 2025 campaigns, budgets, targets, tasks, and the five approved attendee-growth strategies.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CampaignsPage,
});

const statusOptions: { value: CampaignStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "conditional-hold", label: "Conditional hold" },
  { value: "completed", label: "Completed" },
  { value: "draft", label: "Draft" },
];

const taskStatusOptions: { value: TaskStatus; label: string }[] = [
  { value: "todo", label: "To do" },
  { value: "in_progress", label: "In progress" },
  { value: "done", label: "Done" },
  { value: "blocked", label: "Blocked" },
];

const strategyOptions: { value: StrategyKey; label: string }[] = [
  { value: "campus-passport-league", label: "Campus Passport League" },
  { value: "crewpass", label: "CrewPass" },
  { value: "live-fomo-feed", label: "Live FOMO Feed" },
  { value: "pg-community-outreach", label: "PG Community Outreach" },
  { value: "campusfest-easyride", label: "CampusFest EasyRide" },
  { value: "custom", label: "Custom Initiative" },
];

interface CampaignFormState {
  name: string;
  shortName: string;
  strategyKey: StrategyKey;
  channel: string;
  owner: string;
  status: CampaignStatus;
  budgetType: BudgetType;
  plannedBudget: string;
  demoSpendToDate: string;
  plannedRegistrations: string;
  demoReachToDate: string;
  demoRegistrationsToDate: string;
  demoDay1Attendees: string;
  demoDay2Attendees: string;
  demoBothDaysOverlap: string;
  summary: string;
}

const emptyCampaignForm: CampaignFormState = {
  name: "",
  shortName: "",
  strategyKey: "custom",
  channel: "",
  owner: "",
  status: "active",
  budgetType: "committed",
  plannedBudget: "50000",
  demoSpendToDate: "0",
  plannedRegistrations: "500",
  demoReachToDate: "0",
  demoRegistrationsToDate: "0",
  demoDay1Attendees: "0",
  demoDay2Attendees: "0",
  demoBothDaysOverlap: "0",
  summary: "",
};

function toCampaignForm(c: Campaign): CampaignFormState {
  return {
    name: c.name,
    shortName: c.shortName,
    strategyKey: c.strategyKey,
    channel: c.channel,
    owner: c.owner,
    status: c.status,
    budgetType: c.budgetType,
    plannedBudget: String(c.plannedBudget),
    demoSpendToDate: String(c.demoSpendToDate),
    plannedRegistrations: String(c.plannedRegistrations),
    demoReachToDate: String(c.demoReachToDate),
    demoRegistrationsToDate: String(c.demoRegistrationsToDate),
    demoDay1Attendees: String(c.demoDay1Attendees),
    demoDay2Attendees: String(c.demoDay2Attendees),
    demoBothDaysOverlap: String(c.demoBothDaysOverlap),
    summary: c.summary,
  };
}

function parseNonNegInt(value: string): number {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : 0;
}

function CampaignsPage() {
  const { snapshot, metrics } = useGrowthData();
  const [campaignDialogOpen, setCampaignDialogOpen] = useState(false);
  const [editingCampaignId, setEditingCampaignId] = useState<string | null>(null);
  const [campaignForm, setCampaignForm] = useState<CampaignFormState>(emptyCampaignForm);

  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskCampaignId, setTaskCampaignId] = useState(snapshot.campaigns[0]?.id ?? "");
  const [taskOwner, setTaskOwner] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("2025-12-06");
  const [taskPriority, setTaskPriority] = useState<TaskPriority>("medium");
  const [taskNotes, setTaskNotes] = useState("");
  const [taskFilterCampaign, setTaskFilterCampaign] = useState<string>("all");
  const [taskFilterStatus, setTaskFilterStatus] = useState<string>("all");

  const filteredTasks = useMemo(() => {
    return snapshot.tasks.filter((task) => {
      if (taskFilterCampaign !== "all" && task.campaignId !== taskFilterCampaign) return false;
      if (taskFilterStatus !== "all" && task.status !== taskFilterStatus) return false;
      return true;
    });
  }, [snapshot.tasks, taskFilterCampaign, taskFilterStatus]);

  const openCreateCampaign = () => {
    setEditingCampaignId(null);
    setCampaignForm(emptyCampaignForm);
    setCampaignDialogOpen(true);
  };

  const openEditCampaign = (campaign: Campaign) => {
    setEditingCampaignId(campaign.id);
    setCampaignForm(toCampaignForm(campaign));
    setCampaignDialogOpen(true);
  };

  const handleSaveCampaign = (event: React.FormEvent) => {
    event.preventDefault();
    if (!campaignForm.name.trim()) return;

    const payload = {
      name: campaignForm.name.trim(),
      shortName: campaignForm.shortName.trim() || campaignForm.name.trim().slice(0, 14),
      strategyKey: campaignForm.strategyKey,
      channel: campaignForm.channel.trim() || "Growth channel",
      owner: campaignForm.owner.trim() || "Growth Team",
      status: campaignForm.status,
      budgetType: campaignForm.budgetType,
      plannedBudget: parseNonNegInt(campaignForm.plannedBudget),
      demoSpendToDate: parseNonNegInt(campaignForm.demoSpendToDate),
      plannedRegistrations: parseNonNegInt(campaignForm.plannedRegistrations),
      demoReachToDate: parseNonNegInt(campaignForm.demoReachToDate),
      demoRegistrationsToDate: parseNonNegInt(campaignForm.demoRegistrationsToDate),
      demoDay1Attendees: parseNonNegInt(campaignForm.demoDay1Attendees),
      demoDay2Attendees: parseNonNegInt(campaignForm.demoDay2Attendees),
      demoBothDaysOverlap: parseNonNegInt(campaignForm.demoBothDaysOverlap),
      summary: campaignForm.summary.trim() || "Attendee acquisition campaign.",
    };

    if (editingCampaignId) {
      growthActions.updateCampaign(editingCampaignId, payload);
    } else {
      growthActions.createCampaign(payload);
    }
    setCampaignDialogOpen(false);
  };

  const openCreateTask = (defaultCampaignId?: string) => {
    const cid = defaultCampaignId ?? snapshot.campaigns[0]?.id ?? "";
    const owner = snapshot.campaigns.find((c) => c.id === cid)?.owner ?? "Growth Team";
    setTaskTitle("");
    setTaskCampaignId(cid);
    setTaskOwner(owner);
    setTaskDueDate("2025-12-06");
    setTaskPriority("medium");
    setTaskNotes("");
    setTaskDialogOpen(true);
  };

  const handleCreateTask = (event: React.FormEvent) => {
    event.preventDefault();
    if (!taskTitle.trim() || !taskCampaignId) return;
    growthActions.createTask({
      title: taskTitle.trim(),
      campaignId: taskCampaignId,
      owner: taskOwner.trim() || "Growth Team",
      dueDate: taskDueDate || "2025-12-06",
      priority: taskPriority,
      status: "todo",
      notes: taskNotes.trim(),
      source: "manual",
    });
    setTaskDialogOpen(false);
  };

  const totals = [
    {
      label: "Campaigns",
      value: String(snapshot.campaigns.length),
      hint: `${snapshot.campaigns.filter((c) => c.status === "active").length} active`,
    },
    {
      label: "Planned budget",
      value: formatINR(metrics.totalBudget),
      hint: `${formatINR(metrics.committedBudget)} committed + ${formatINR(metrics.reserveBudget)} reserve`,
    },
    {
      label: "Demo spend to date",
      value: formatINR(metrics.demoSpendToDate),
      hint: `${formatPercent(metrics.demoTotalBudgetUtilization)} of total budget`,
    },
    {
      label: "Campaign tasks",
      value: `${metrics.tasksSummary.done} / ${metrics.tasksSummary.total}`,
      hint: `${metrics.tasksSummary.inProgress} in progress · ${metrics.tasksSummary.todo} to do`,
    },
  ];

  const { collegePassports, crewPassGroups, liveFomoUpdates, pgOutreachGroups, easyRideRoutes } =
    snapshot.demoStrategyDetails;

  return (
    <PageShell>
      <PageHeader
        eyebrow="Acquisition & Execution"
        title="Campaigns & Strategies"
        description="Create and edit campaigns, track budgets and actuals, manage execution tasks, and control the five approved strategies. Changes persist locally."
      >
        <DemoBadge />
        <Button type="button" variant="outline" onClick={() => openCreateTask()}>
          <ListTodo className="size-4" />
          New task
        </Button>
        <Button type="button" onClick={openCreateCampaign}>
          <Plus className="size-4" />
          New campaign
        </Button>
      </PageHeader>

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {totals.map((item) => (
          <div key={item.label} className="rounded-xl border bg-card p-5 shadow-card">
            <dt className="text-sm text-muted-foreground">{item.label}</dt>
            <dd className="mt-2 font-display text-2xl font-semibold tabular-nums">{item.value}</dd>
            <p className="mt-1 text-xs text-muted-foreground">{item.hint}</p>
          </div>
        ))}
      </dl>

      <SectionCard
        title="All campaigns"
        description="Edit budgets, spend, targets, status, owners, and attendance check-ins; dashboard KPIs update automatically"
      >
        <div className="-mx-5 -my-5 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-5">Campaign</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Budget / Spend</TableHead>
                <TableHead className="text-right">Target / Reg</TableHead>
                <TableHead className="text-right">Unique Att / Show-up</TableHead>
                <TableHead className="text-right">CPR / CPA</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {snapshot.campaigns.map((campaign) => {
                const uniqueAtt = campaignUniqueAttendees(campaign);
                const reserve = campaign.budgetType === "conditional-reserve";
                return (
                  <TableRow key={campaign.id}>
                    <TableCell className="pl-5">
                      <div className="min-w-[180px]">
                        <p className="flex flex-wrap items-center gap-1.5 font-medium text-card-foreground">
                          <span>{campaign.name}</span>
                          {reserve && <Pill tone="warning">Conditional reserve</Pill>}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{campaign.channel}</p>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {campaign.owner}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={campaign.status}
                        onValueChange={(value) =>
                          growthActions.updateCampaign(campaign.id, {
                            status: value as CampaignStatus,
                          })
                        }
                      >
                        <SelectTrigger
                          className="h-8 w-[145px] text-xs"
                          aria-label={`Status for ${campaign.name}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {statusOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right text-sm tabular-nums">
                      <p className="font-medium text-card-foreground">
                        {formatINR(campaign.demoSpendToDate)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        of {formatINR(campaign.plannedBudget)} (
                        {formatPercent(budgetUtilization(campaign))})
                      </p>
                    </TableCell>
                    <TableCell className="min-w-[150px] text-right text-sm tabular-nums">
                      <p className="font-medium text-card-foreground">
                        {formatCount(campaign.demoRegistrationsToDate)} /{" "}
                        {formatCount(campaign.plannedRegistrations)}
                      </p>
                      <div className="mt-1">
                        <ProgressBar
                          label={`${campaign.name} registration target`}
                          fraction={registrationProgress(campaign)}
                          tone={reserve ? "warning" : "primary"}
                        />
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right text-sm tabular-nums">
                      <p className="font-medium text-card-foreground">{formatCount(uniqueAtt)}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatPercent(campaignShowUpRate(campaign))} show-up
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right text-xs tabular-nums text-muted-foreground">
                      {campaign.demoSpendToDate > 0 ? (
                        <div>
                          <p>CPR {formatINR(campaignCostPerRegistration(campaign))}</p>
                          <p>CPA {formatINR(campaignCostPerAttendee(campaign))}</p>
                        </div>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditCampaign(campaign)}
                          aria-label={`Edit ${campaign.name}`}
                        >
                          <Pencil className="size-3.5" />
                          Edit
                        </Button>
                        {snapshot.campaigns.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 text-muted-foreground hover:text-destructive"
                            onClick={() => growthActions.deleteCampaign(campaign.id)}
                            aria-label={`Delete ${campaign.name}`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </SectionCard>

      <SectionCard
        title="Five approved strategy trackers"
        description="Operational trackers tailored to CampusFest 2025 Bengaluru growth channels (demo records)"
      >
        <Tabs defaultValue="campus-passport-league" className="w-full">
          <TabsList className="mb-4 flex h-auto flex-wrap justify-start gap-1">
            <TabsTrigger value="campus-passport-league">Campus Passport</TabsTrigger>
            <TabsTrigger value="crewpass">CrewPass</TabsTrigger>
            <TabsTrigger value="live-fomo-feed">Live FOMO Feed</TabsTrigger>
            <TabsTrigger value="pg-community-outreach">PG Community Outreach</TabsTrigger>
            <TabsTrigger value="campusfest-easyride">EasyRide Shuttles</TabsTrigger>
          </TabsList>

          <TabsContent value="campus-passport-league" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="text-muted-foreground">
                College ambassadors and unique campus codes tracking registrations and verified
                attendance by college.
              </p>
              <Pill tone="primary">{collegePassports.length} active colleges (demo)</Pill>
            </div>
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>College</TableHead>
                    <TableHead>Campaign Code</TableHead>
                    <TableHead>Ambassador</TableHead>
                    <TableHead className="text-right">Registrations</TableHead>
                    <TableHead className="text-right">Attendees</TableHead>
                    <TableHead className="text-right">Show-up</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {collegePassports.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">{row.collegeName}</TableCell>
                      <TableCell>
                        <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{row.code}</code>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{row.ambassador}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCount(row.demoRegistrations)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCount(row.demoAttendees)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {formatPercent(row.demoAttendees / row.demoRegistrations)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="crewpass" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="text-muted-foreground">
                Group &amp; friend referral codes tracking group registration commitment and
                show-up.
              </p>
              <Pill tone="primary">Highest retention channel (demo)</Pill>
            </div>
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Referral Code</TableHead>
                    <TableHead className="text-right">Crew Size</TableHead>
                    <TableHead className="text-right">Groups</TableHead>
                    <TableHead className="text-right">Registrations</TableHead>
                    <TableHead className="text-right">Attendees</TableHead>
                    <TableHead className="text-right">Show-up</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {crewPassGroups.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <code className="rounded bg-muted px-1.5 py-0.5 text-xs font-medium">
                          {row.referralCode}
                        </code>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {row.crewSize} friends
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCount(row.groupsCount)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCount(row.demoRegistrations)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCount(row.demoAttendees)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {formatPercent(row.demoAttendees / row.demoRegistrations)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="live-fomo-feed" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="text-muted-foreground">
                Opt-in WhatsApp and Instagram event drops focused on registered attendees who have
                not arrived yet.
              </p>
              <Pill tone="info">
                <Radio className="mr-1 size-3" /> Opt-in arrival nudges
              </Pill>
            </div>
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Channel</TableHead>
                    <TableHead>Audience Segment</TableHead>
                    <TableHead>Timing</TableHead>
                    <TableHead className="text-right">Recipients</TableHead>
                    <TableHead className="text-right">Engagement</TableHead>
                    <TableHead className="text-right">Est. Attendance Lift</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {liveFomoUpdates.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">{row.channel}</TableCell>
                      <TableCell>{row.audienceSegment}</TableCell>
                      <TableCell className="text-muted-foreground">{row.sentAt}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCount(row.demoRecipients)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatPercent(row.demoEngagementRate)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-primary">
                        +{formatPercent(row.demoAttendanceLift)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="pg-community-outreach" className="space-y-3">
            <Alert>
              <ShieldAlert className="size-4" />
              <AlertTitle>Cooperative PG outreach policy</AlertTitle>
              <AlertDescription>
                PG Community Outreach focuses on local PG ambassadors, community info desks, and
                shared group activations. Do not run PG-vs-PG leaderboards or competitions.
              </AlertDescription>
            </Alert>
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bengaluru Cluster</TableHead>
                    <TableHead>Community Group</TableHead>
                    <TableHead>Ambassador</TableHead>
                    <TableHead>Local Activation</TableHead>
                    <TableHead className="text-right">Registrations</TableHead>
                    <TableHead className="text-right">Attendees</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pgOutreachGroups.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">{row.clusterArea}</TableCell>
                      <TableCell>{row.pgGroupName}</TableCell>
                      <TableCell className="text-muted-foreground">{row.ambassador}</TableCell>
                      <TableCell className="text-muted-foreground">{row.activationType}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCount(row.demoRegistrations)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCount(row.demoAttendees)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="campusfest-easyride" className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-lg border bg-muted/30 p-3.5">
                <p className="text-xs text-muted-foreground">Total Reservations</p>
                <p className="mt-1 font-display text-xl font-semibold tabular-nums">
                  {formatCount(metrics.easyRide.totalReservations)} /{" "}
                  {formatCount(metrics.easyRide.totalCapacity)}
                </p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3.5">
                <p className="text-xs text-muted-foreground">Overall Occupancy</p>
                <p className="mt-1 font-display text-xl font-semibold tabular-nums">
                  {formatPercent(metrics.easyRide.occupancyRate)}
                </p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3.5">
                <p className="text-xs text-muted-foreground">Active Route Cost</p>
                <p className="mt-1 font-display text-xl font-semibold tabular-nums">
                  {formatINR(metrics.easyRide.estimatedActiveCost)}
                </p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3.5">
                <p className="text-xs text-muted-foreground">Verified Shuttle Attendees</p>
                <p className="mt-1 font-display text-xl font-semibold tabular-nums">
                  {formatCount(metrics.easyRide.verifiedShuttleAttendees)}
                </p>
              </div>
            </div>

            <Alert>
              <Bus className="size-4" />
              <AlertTitle>Conditional reserve guidance</AlertTitle>
              <AlertDescription>{metrics.easyRide.recommendationReason}</AlertDescription>
            </Alert>

            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Route</TableHead>
                    <TableHead>Hub / Cluster</TableHead>
                    <TableHead className="text-right">Buses / Seats</TableHead>
                    <TableHead className="text-right">Reservations (Occupancy)</TableHead>
                    <TableHead className="text-right">Est. Cost</TableHead>
                    <TableHead className="text-right">Verified Attendees</TableHead>
                    <TableHead className="text-right">Operate Route</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {easyRideRoutes.map((route) => {
                    const cap = routeTotalCapacity(route);
                    const occ = routeOccupancy(route);
                    const cost = routeTotalCost(route);
                    return (
                      <TableRow key={route.id}>
                        <TableCell className="font-medium">{route.routeName}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {route.clusterOrHub}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {route.busesReserved} ({cap} seats)
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          <span className={occ >= 0.7 ? "font-medium text-primary" : undefined}>
                            {formatCount(route.demoReservations)} ({formatPercent(occ)})
                          </span>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{formatINR(cost)}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatCount(route.demoVerifiedShuttleAttendees)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <span className="text-xs text-muted-foreground">
                              {route.active ? "Active" : "On hold"}
                            </span>
                            <Switch
                              checked={route.active}
                              onCheckedChange={(checked) =>
                                growthActions.toggleEasyRideRoute(route.id, checked)
                              }
                              aria-label={`Operate ${route.routeName}`}
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </SectionCard>

      <SectionCard
        title="Campaign execution tasks"
        description="Assign owners, set deadlines, track status, and convert AI recommendations into tracked work"
        action={
          <Button type="button" size="sm" onClick={() => openCreateTask()}>
            <Plus className="size-3.5" />
            Add task
          </Button>
        }
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Label htmlFor="filter-task-campaign" className="text-xs text-muted-foreground">
              Campaign
            </Label>
            <Select value={taskFilterCampaign} onValueChange={setTaskFilterCampaign}>
              <SelectTrigger id="filter-task-campaign" className="h-8 w-[190px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All campaigns</SelectItem>
                {snapshot.campaigns.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <Label htmlFor="filter-task-status" className="text-xs text-muted-foreground">
              Status
            </Label>
            <Select value={taskFilterStatus} onValueChange={setTaskFilterStatus}>
              <SelectTrigger id="filter-task-status" className="h-8 w-[140px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {taskStatusOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2.5">
          {filteredTasks.length === 0 ? (
            <div className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
              No tasks match the selected filters.
            </div>
          ) : (
            filteredTasks.map((task) => {
              const campaignName =
                snapshot.campaigns.find((c) => c.id === task.campaignId)?.name ?? "Campaign";
              return (
                <div
                  key={task.id}
                  className="flex flex-col gap-3 rounded-lg border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {task.status === "done" ? (
                        <CheckCircle2 className="size-4 shrink-0 text-primary" />
                      ) : (
                        <Megaphone className="size-4 shrink-0 text-muted-foreground" />
                      )}
                      <p
                        className={
                          task.status === "done"
                            ? "text-sm font-medium text-muted-foreground line-through"
                            : "text-sm font-medium text-card-foreground"
                        }
                      >
                        {task.title}
                      </p>
                      <Pill
                        tone={
                          task.priority === "high"
                            ? "warning"
                            : task.priority === "medium"
                              ? "info"
                              : "neutral"
                        }
                      >
                        {task.priority}
                      </Pill>
                      {task.source === "ai-recommendation" && (
                        <Pill tone="primary">
                          <Sparkles className="mr-1 size-3" />
                          AI Analyst
                        </Pill>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      <Users className="mr-1 inline size-3" />
                      {campaignName} · Owner: {task.owner} · Due {task.dueDate}
                    </p>
                    {task.notes && (
                      <p className="mt-1 text-xs text-muted-foreground">{task.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <Select
                      value={task.status}
                      onValueChange={(value) =>
                        growthActions.updateTask(task.id, { status: value as TaskStatus })
                      }
                    >
                      <SelectTrigger
                        className="h-8 w-[135px] text-xs"
                        aria-label={`Status for task ${task.title}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {taskStatusOptions.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-muted-foreground hover:text-destructive"
                      onClick={() => growthActions.deleteTask(task.id)}
                      aria-label={`Delete task ${task.title}`}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </SectionCard>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <SectionCard
          title="Registrations by campaign"
          description="Planned split against demo registrations to date"
          action={<Pill tone="warning">Demo snapshot</Pill>}
        >
          <CampaignRegistrationsChart />
        </SectionCard>
        <SectionCard
          title="Campaign unit economics (CPR vs CPA)"
          description="Cost per registration and cost per unique attendee in ₹"
          action={<Pill tone="warning">Demo snapshot</Pill>}
        >
          <CampaignComparisonChart />
        </SectionCard>
      </div>

      <SectionCard
        title="Budget allocation and utilization"
        description="Committed budgets vs CampusFest EasyRide conditional reserve"
        action={<Pill tone="warning">Demo snapshot</Pill>}
      >
        <BudgetChart />
      </SectionCard>

      <Dialog open={campaignDialogOpen} onOpenChange={setCampaignDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingCampaignId ? "Edit campaign" : "Create new campaign"}</DialogTitle>
            <DialogDescription>
              Updates persist across refreshes and recalculate dashboard KPIs, funnel rates, and AI
              context immediately.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveCampaign} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="camp-name">Campaign name</Label>
                <Input
                  id="camp-name"
                  value={campaignForm.name}
                  onChange={(e) => setCampaignForm((f) => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="camp-short">Short chart label</Label>
                <Input
                  id="camp-short"
                  value={campaignForm.shortName}
                  onChange={(e) => setCampaignForm((f) => ({ ...f, shortName: e.target.value }))}
                  placeholder="e.g. Passport"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="camp-strategy">Strategy</Label>
                <Select
                  value={campaignForm.strategyKey}
                  onValueChange={(value) =>
                    setCampaignForm((f) => ({ ...f, strategyKey: value as StrategyKey }))
                  }
                >
                  <SelectTrigger id="camp-strategy">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {strategyOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="camp-status">Status</Label>
                <Select
                  value={campaignForm.status}
                  onValueChange={(value) =>
                    setCampaignForm((f) => ({ ...f, status: value as CampaignStatus }))
                  }
                >
                  <SelectTrigger id="camp-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="camp-budget-type">Budget type</Label>
                <Select
                  value={campaignForm.budgetType}
                  onValueChange={(value) =>
                    setCampaignForm((f) => ({ ...f, budgetType: value as BudgetType }))
                  }
                >
                  <SelectTrigger id="camp-budget-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="committed">Committed</SelectItem>
                    <SelectItem value="conditional-reserve">Conditional reserve</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="camp-channel">Channel</Label>
                <Input
                  id="camp-channel"
                  value={campaignForm.channel}
                  onChange={(e) => setCampaignForm((f) => ({ ...f, channel: e.target.value }))}
                  placeholder="e.g. College ambassadors"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="camp-owner">Owner</Label>
                <Input
                  id="camp-owner"
                  value={campaignForm.owner}
                  onChange={(e) => setCampaignForm((f) => ({ ...f, owner: e.target.value }))}
                  placeholder="e.g. Ananya Rao"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="camp-budget">Planned budget (₹)</Label>
                <Input
                  id="camp-budget"
                  type="number"
                  min={0}
                  value={campaignForm.plannedBudget}
                  onChange={(e) =>
                    setCampaignForm((f) => ({ ...f, plannedBudget: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="camp-spend">Demo spend (₹)</Label>
                <Input
                  id="camp-spend"
                  type="number"
                  min={0}
                  value={campaignForm.demoSpendToDate}
                  onChange={(e) =>
                    setCampaignForm((f) => ({ ...f, demoSpendToDate: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="camp-target-reg">Reg target</Label>
                <Input
                  id="camp-target-reg"
                  type="number"
                  min={0}
                  value={campaignForm.plannedRegistrations}
                  onChange={(e) =>
                    setCampaignForm((f) => ({ ...f, plannedRegistrations: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="camp-reach">Demo reach</Label>
                <Input
                  id="camp-reach"
                  type="number"
                  min={0}
                  value={campaignForm.demoReachToDate}
                  onChange={(e) =>
                    setCampaignForm((f) => ({ ...f, demoReachToDate: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="camp-reg">Demo registrations</Label>
                <Input
                  id="camp-reg"
                  type="number"
                  min={0}
                  value={campaignForm.demoRegistrationsToDate}
                  onChange={(e) =>
                    setCampaignForm((f) => ({ ...f, demoRegistrationsToDate: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="camp-d1">Day 1 attendees (demo)</Label>
                <Input
                  id="camp-d1"
                  type="number"
                  min={0}
                  value={campaignForm.demoDay1Attendees}
                  onChange={(e) =>
                    setCampaignForm((f) => ({ ...f, demoDay1Attendees: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="camp-d2">Day 2 attendees (demo)</Label>
                <Input
                  id="camp-d2"
                  type="number"
                  min={0}
                  value={campaignForm.demoDay2Attendees}
                  onChange={(e) =>
                    setCampaignForm((f) => ({ ...f, demoDay2Attendees: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="camp-overlap">Both-days overlap</Label>
                <Input
                  id="camp-overlap"
                  type="number"
                  min={0}
                  value={campaignForm.demoBothDaysOverlap}
                  onChange={(e) =>
                    setCampaignForm((f) => ({ ...f, demoBothDaysOverlap: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="camp-summary">Strategy summary</Label>
              <Textarea
                id="camp-summary"
                rows={2}
                value={campaignForm.summary}
                onChange={(e) => setCampaignForm((f) => ({ ...f, summary: e.target.value }))}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCampaignDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                {editingCampaignId ? "Save campaign" : "Create campaign"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={taskDialogOpen} onOpenChange={setTaskDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create campaign task</DialogTitle>
            <DialogDescription>
              Assign an owner and deadline linked to one of your active campaigns.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateTask} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="new-task-title">Task title</Label>
              <Input
                id="new-task-title"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="e.g. Confirm RVCE ambassador booth schedule"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="new-task-campaign">Campaign</Label>
                <Select value={taskCampaignId} onValueChange={setTaskCampaignId}>
                  <SelectTrigger id="new-task-campaign">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {snapshot.campaigns.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-task-priority">Priority</Label>
                <Select
                  value={taskPriority}
                  onValueChange={(value) => setTaskPriority(value as TaskPriority)}
                >
                  <SelectTrigger id="new-task-priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="new-task-owner">Owner</Label>
                <Input
                  id="new-task-owner"
                  value={taskOwner}
                  onChange={(e) => setTaskOwner(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-task-due">Deadline</Label>
                <Input
                  id="new-task-due"
                  type="date"
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-task-notes">Notes (optional)</Label>
              <Textarea
                id="new-task-notes"
                rows={2}
                value={taskNotes}
                onChange={(e) => setTaskNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTaskDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create task</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}
