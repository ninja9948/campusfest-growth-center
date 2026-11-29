import type { Campaign, GrowthSnapshot } from "./types";

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const ratio = (part: number, whole: number) => (whole === 0 ? 0 : part / whole);

export interface GrowthMetrics {
  totalBudget: number;
  committedBudget: number;
  reserveBudget: number;
  registrationRate: number;
  showUpRate: number;
  costPerRegistration: number;
  costPerAttendee: number;
  demoRegistrationsToDate: number;
  demoSpendToDate: number;
}

/** Every rate, cost and total shown in the app comes from here. */
export function deriveMetrics(snapshot: GrowthSnapshot): GrowthMetrics {
  const { plan, campaigns } = snapshot;
  const totalBudget = sum(campaigns.map((c) => c.plannedBudget));
  const reserveBudget = sum(
    campaigns.filter((c) => c.budgetType === "conditional-reserve").map((c) => c.plannedBudget),
  );

  return {
    totalBudget,
    reserveBudget,
    committedBudget: totalBudget - reserveBudget,
    registrationRate: ratio(plan.registrations, plan.uniqueReach),
    showUpRate: ratio(plan.actualUniqueAttendees, plan.registrations),
    costPerRegistration: ratio(totalBudget, plan.registrations),
    costPerAttendee: ratio(totalBudget, plan.actualUniqueAttendees),
    demoRegistrationsToDate: sum(campaigns.map((c) => c.demoRegistrationsToDate)),
    demoSpendToDate: sum(campaigns.map((c) => c.demoSpendToDate)),
  };
}

export const budgetUtilization = (campaign: Campaign) =>
  ratio(campaign.demoSpendToDate, campaign.plannedBudget);

export const registrationProgress = (campaign: Campaign) =>
  ratio(campaign.demoRegistrationsToDate, campaign.plannedRegistrations);

export { ratio };
