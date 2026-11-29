// Shapes shared by the demo data today and a future Supabase-backed source.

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

export type BudgetType = "committed" | "conditional-reserve";

export interface Campaign {
  id: string;
  name: string;
  shortName: string;
  channel: string;
  summary: string;
  plannedBudget: number;
  budgetType: BudgetType;
  /** Illustrative split of the registration plan. */
  plannedRegistrations: number;
  /** Synthetic progress snapshot, not real event performance. */
  demoRegistrationsToDate: number;
  /** Synthetic progress snapshot, not real event performance. */
  demoSpendToDate: number;
}

export interface ActivityItem {
  id: string;
  campaignId: string;
  title: string;
  detail: string;
  when: string;
  kind: "launch" | "budget" | "milestone" | "review";
}

export interface GrowthSnapshot {
  event: EventInfo;
  plan: FunnelPlan;
  /** Synthetic progress snapshot. Attendance stays null until event day. */
  demoProgress: {
    uniqueReachToDate: number;
    attendeesToDate: number | null;
  };
  campaigns: Campaign[];
  activity: ActivityItem[];
}
