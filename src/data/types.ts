// Shapes shared by the persisted demo store today and a future Supabase-backed source.

export interface EventInfo {
  productName: string;
  eventName: string;
  city: string;
  dataNotice: string;
}

export interface FunnelPlan {
  uniqueReach: number;
  registrations: number;
  actualUniqueAttendees: number;
}

export interface StretchPlan extends FunnelPlan {
  budget: number;
}

export type ScenarioKey = "base" | "stretch";

export type BudgetType = "committed" | "conditional-reserve";

export type CampaignStatus = "active" | "paused" | "conditional-hold" | "completed" | "draft";

export type StrategyKey =
  | "campus-passport-league"
  | "crewpass"
  | "pg-community-outreach"
  | "live-fomo-feed"
  | "campusfest-easyride"
  | "custom";

export interface Campaign {
  id: string;
  strategyKey: StrategyKey;
  name: string;
  shortName: string;
  channel: string;
  owner: string;
  status: CampaignStatus;
  summary: string;
  plannedBudget: number;
  budgetType: BudgetType;
  /** Illustrative split of the registration plan. */
  plannedRegistrations: number;
  /** Synthetic progress snapshot, not real event performance. */
  demoReachToDate: number;
  /** Synthetic progress snapshot, not real event performance. */
  demoRegistrationsToDate: number;
  /** Synthetic progress snapshot, not real event performance. */
  demoSpendToDate: number;
  /** Synthetic Day 1 attendance check-ins, not real event performance. */
  demoDay1Attendees: number;
  /** Synthetic Day 2 attendance check-ins, not real event performance. */
  demoDay2Attendees: number;
  /** Synthetic repeat attendees present on both Day 1 & Day 2 (for deduplication). */
  demoBothDaysOverlap: number;
}

export type TaskStatus = "todo" | "in_progress" | "done" | "blocked";
export type TaskPriority = "high" | "medium" | "low";

export interface CampaignTask {
  id: string;
  campaignId: string;
  title: string;
  owner: string;
  dueDate: string;
  status: TaskStatus;
  priority: TaskPriority;
  notes?: string;
  createdAt: string;
  source?: "manual" | "ai-recommendation";
}

export interface ActivityItem {
  id: string;
  campaignId: string;
  title: string;
  detail: string;
  when: string;
  kind: "launch" | "budget" | "milestone" | "review" | "task";
}

export interface DailyTrendPoint {
  date: string;
  label: string;
  phase: "pre-event" | "event-day";
  demoDailyRegistrations: number;
  demoCumulativeRegistrations: number;
  demoTargetCumulative: number;
  demoDay1CheckIns: number;
  demoDay2CheckIns: number;
  demoUniqueAttendeesCumulative: number;
}

export interface CollegePassportRow {
  id: string;
  collegeName: string;
  code: string;
  ambassador: string;
  demoRegistrations: number;
  demoAttendees: number;
}

export interface CrewPassGroupRow {
  id: string;
  referralCode: string;
  crewSize: number;
  groupsCount: number;
  demoRegistrations: number;
  demoAttendees: number;
}

export interface LiveFomoUpdateRow {
  id: string;
  channel: "WhatsApp" | "Instagram";
  audienceSegment: string;
  sentAt: string;
  demoRecipients: number;
  demoEngagementRate: number;
  demoAttendanceLift: number;
}

/** PG Community Outreach avoids PG-vs-PG competitions per strategy rules. */
export interface PgOutreachGroupRow {
  id: string;
  clusterArea: string;
  pgGroupName: string;
  ambassador: string;
  activationType: string;
  demoRegistrations: number;
  demoAttendees: number;
}

export interface EasyRideRouteRow {
  id: string;
  routeName: string;
  clusterOrHub: string;
  busesReserved: number;
  seatCapacity: number;
  demoReservations: number;
  demoVerifiedShuttleAttendees: number;
  estimatedCostPerBus: number;
  active: boolean;
}

export interface StrategyDetails {
  collegePassports: CollegePassportRow[];
  crewPassGroups: CrewPassGroupRow[];
  liveFomoUpdates: LiveFomoUpdateRow[];
  pgOutreachGroups: PgOutreachGroupRow[];
  easyRideRoutes: EasyRideRouteRow[];
}

export interface GrowthSnapshot {
  event: EventInfo;
  activeScenario: ScenarioKey;
  plan: FunnelPlan;
  stretchPlan: StretchPlan;
  /** Synthetic progress snapshot kept for repository compatibility. */
  demoProgress: {
    uniqueReachToDate: number;
    attendeesToDate: number | null;
  };
  campaigns: Campaign[];
  tasks: CampaignTask[];
  activity: ActivityItem[];
  demoDailyTrends: DailyTrendPoint[];
  demoStrategyDetails: StrategyDetails;
}
