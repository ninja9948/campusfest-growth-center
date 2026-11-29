import type { Campaign, EasyRideRouteRow, GrowthSnapshot } from "./types";

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
export const ratio = (part: number, whole: number) => (whole <= 0 ? 0 : part / whole);

/** Reusable metric formula helpers (single source of truth across all pages & AI analyst). */
export const registrationConversionRate = (registrations: number, reach: number) =>
  ratio(registrations, reach);

export const showUpRate = (uniqueAttendees: number, registrations: number) =>
  ratio(uniqueAttendees, registrations);

export const costPerRegistration = (spendOrBudget: number, registrations: number) =>
  ratio(spendOrBudget, registrations);

export const costPerAttendee = (spendOrBudget: number, uniqueAttendees: number) =>
  ratio(spendOrBudget, uniqueAttendees);

export const incrementalCostPerAttendee = (incrementalCost: number, incrementalAttendees: number) =>
  ratio(incrementalCost, incrementalAttendees);

export const budgetUtilizationRatio = (spend: number, budget: number) => ratio(spend, budget);

export const targetAchievement = (actual: number, target: number) => ratio(actual, target);

export const shuttleOccupancy = (reservations: number, totalCapacity: number) =>
  ratio(reservations, totalCapacity);

/** Deduplicate attendees across Day 1 and Day 2 so repeat visitors are counted once. */
export function deduplicateAttendees(
  day1Attendees: number,
  day2Attendees: number,
  bothDaysOverlap: number,
): number {
  const safeDay1 = Math.max(0, day1Attendees);
  const safeDay2 = Math.max(0, day2Attendees);
  const validOverlap = Math.max(0, Math.min(bothDaysOverlap, safeDay1, safeDay2));
  return Math.max(0, safeDay1 + safeDay2 - validOverlap);
}

export const campaignUniqueAttendees = (campaign: Campaign) =>
  deduplicateAttendees(
    campaign.demoDay1Attendees,
    campaign.demoDay2Attendees,
    campaign.demoBothDaysOverlap,
  );

export const campaignRegistrationRate = (campaign: Campaign) =>
  registrationConversionRate(campaign.demoRegistrationsToDate, campaign.demoReachToDate);

export const campaignShowUpRate = (campaign: Campaign) =>
  showUpRate(campaignUniqueAttendees(campaign), campaign.demoRegistrationsToDate);

export const campaignCostPerRegistration = (campaign: Campaign) =>
  costPerRegistration(campaign.demoSpendToDate, campaign.demoRegistrationsToDate);

export const campaignCostPerAttendee = (campaign: Campaign) =>
  costPerAttendee(campaign.demoSpendToDate, campaignUniqueAttendees(campaign));

export const budgetUtilization = (campaign: Campaign) =>
  budgetUtilizationRatio(campaign.demoSpendToDate, campaign.plannedBudget);

export const registrationProgress = (campaign: Campaign) =>
  targetAchievement(campaign.demoRegistrationsToDate, campaign.plannedRegistrations);

export const routeTotalCapacity = (route: EasyRideRouteRow) =>
  Math.max(0, route.busesReserved * route.seatCapacity);

export const routeTotalCost = (route: EasyRideRouteRow) =>
  Math.max(0, route.busesReserved * route.estimatedCostPerBus);

export const routeOccupancy = (route: EasyRideRouteRow) =>
  shuttleOccupancy(route.demoReservations, routeTotalCapacity(route));

export interface EasyRideSummary {
  totalRoutes: number;
  activeRoutes: number;
  totalBusesReserved: number;
  totalCapacity: number;
  totalReservations: number;
  verifiedShuttleAttendees: number;
  occupancyRate: number;
  estimatedActiveCost: number;
  estimatedTotalRouteCost: number;
  incrementalCostPerAttendee: number;
  shouldActivate: boolean;
  recommendationReason: string;
}

export interface TasksSummary {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
  blocked: number;
}

export interface GrowthMetrics {
  // Base plan metrics (preserved for backward compatibility and baseline reference)
  totalBudget: number;
  committedBudget: number;
  reserveBudget: number;
  registrationRate: number;
  showUpRate: number;
  costPerRegistration: number;
  costPerAttendee: number;

  // Active scenario targets (Base vs Stretch)
  activeTargetReach: number;
  activeTargetRegistrations: number;
  activeTargetAttendees: number;
  activeTargetBudget: number;
  activeTargetRegistrationRate: number;
  activeTargetShowUpRate: number;
  activeTargetCostPerRegistration: number;
  activeTargetCostPerAttendee: number;

  // Live / synthetic demo-to-date metrics derived from campaigns
  demoReachToDate: number;
  demoRegistrationsToDate: number;
  demoSpendToDate: number;
  demoDay1Attendees: number;
  demoDay2Attendees: number;
  demoBothDaysOverlap: number;
  demoUniqueAttendeesToDate: number;
  demoRegistrationConversionRate: number;
  demoShowUpRate: number;
  demoCostPerRegistration: number;
  demoCostPerAttendee: number;
  demoCommittedBudgetUtilization: number;
  demoTotalBudgetUtilization: number;

  // Target achievement ratios against active scenario
  reachAchievement: number;
  registrationAchievement: number;
  attendeeAchievement: number;
  budgetUtilizationAchievement: number;

  // Funnel drop-offs (actual demo vs target)
  funnelDropOffReachToReg: number;
  funnelDropOffRegToAttendee: number;

  easyRide: EasyRideSummary;
  tasksSummary: TasksSummary;
}

/** Every rate, cost and total shown in the app comes from here. */
export function deriveMetrics(snapshot: GrowthSnapshot): GrowthMetrics {
  const { plan, stretchPlan, activeScenario, campaigns, tasks, demoStrategyDetails } = snapshot;

  const totalBudget = sum(campaigns.map((c) => c.plannedBudget));
  const reserveBudget = sum(
    campaigns.filter((c) => c.budgetType === "conditional-reserve").map((c) => c.plannedBudget),
  );
  const committedBudget = totalBudget - reserveBudget;

  const activePlan = activeScenario === "stretch" ? stretchPlan : plan;
  const activeTargetBudget = activeScenario === "stretch" ? stretchPlan.budget : totalBudget;

  const campaignReachSum = sum(campaigns.map((c) => c.demoReachToDate));
  const demoReachToDate =
    campaignReachSum > 0 ? campaignReachSum : snapshot.demoProgress.uniqueReachToDate;
  const demoRegistrationsToDate = sum(campaigns.map((c) => c.demoRegistrationsToDate));
  const demoSpendToDate = sum(campaigns.map((c) => c.demoSpendToDate));
  const demoDay1Attendees = sum(campaigns.map((c) => c.demoDay1Attendees));
  const demoDay2Attendees = sum(campaigns.map((c) => c.demoDay2Attendees));
  const demoBothDaysOverlap = sum(
    campaigns.map((c) => Math.min(c.demoBothDaysOverlap, c.demoDay1Attendees, c.demoDay2Attendees)),
  );
  const demoUniqueAttendeesToDate = sum(campaigns.map(campaignUniqueAttendees));

  const demoShowUp = showUpRate(demoUniqueAttendeesToDate, demoRegistrationsToDate);

  // EasyRide metrics
  const routes = demoStrategyDetails.easyRideRoutes;
  const activeRouteList = routes.filter((r) => r.active);
  const totalCapacity = sum(routes.map(routeTotalCapacity));
  const totalReservations = sum(routes.map((r) => r.demoReservations));
  const verifiedShuttleAttendees = sum(routes.map((r) => r.demoVerifiedShuttleAttendees));
  const estimatedActiveCost = sum(activeRouteList.map(routeTotalCost));
  const estimatedTotalRouteCost = sum(routes.map(routeTotalCost));
  const occupancyRate = shuttleOccupancy(totalReservations, totalCapacity);

  const easyRideCampaign = campaigns.find((c) => c.strategyKey === "campusfest-easyride");
  const easyRideActualSpend =
    easyRideCampaign && easyRideCampaign.demoSpendToDate > 0
      ? easyRideCampaign.demoSpendToDate
      : estimatedActiveCost;
  const easyRideIncrementalCpa = incrementalCostPerAttendee(
    easyRideActualSpend,
    verifiedShuttleAttendees,
  );

  // Activation decision rule: activate selective high-demand routes if occupancy >= 65%
  // or if show-up rate lags target by >= 3 percentage points.
  const highDemandRoutes = routes.filter((r) => routeOccupancy(r) >= 0.7).length;
  const targetShowUp = showUpRate(activePlan.actualUniqueAttendees, activePlan.registrations);
  const showUpGap = targetShowUp - demoShowUp;
  const shouldActivate =
    activeRouteList.length > 0 ||
    (highDemandRoutes > 0 && (occupancyRate >= 0.65 || showUpGap >= 0.02));
  const recommendationReason =
    activeRouteList.length > 0
      ? `${activeRouteList.length} route(s) active; monitor verified shuttle check-ins vs incremental CPA.`
      : highDemandRoutes > 0
        ? `${highDemandRoutes} of ${routes.length} routes have >=70% reservation demand (${Math.round(occupancyRate * 100)}% overall). Activate only high-demand clusters rather than releasing the full ${reserveBudget.toLocaleString("en-IN")} reserve.`
        : "Keep reserve on hold: shuttle demand is below the 70% route threshold.";

  return {
    totalBudget,
    reserveBudget,
    committedBudget,
    registrationRate: registrationConversionRate(plan.registrations, plan.uniqueReach),
    showUpRate: showUpRate(plan.actualUniqueAttendees, plan.registrations),
    costPerRegistration: costPerRegistration(totalBudget, plan.registrations),
    costPerAttendee: costPerAttendee(totalBudget, plan.actualUniqueAttendees),

    activeTargetReach: activePlan.uniqueReach,
    activeTargetRegistrations: activePlan.registrations,
    activeTargetAttendees: activePlan.actualUniqueAttendees,
    activeTargetBudget,
    activeTargetRegistrationRate: registrationConversionRate(
      activePlan.registrations,
      activePlan.uniqueReach,
    ),
    activeTargetShowUpRate: targetShowUp,
    activeTargetCostPerRegistration: costPerRegistration(
      activeTargetBudget,
      activePlan.registrations,
    ),
    activeTargetCostPerAttendee: costPerAttendee(
      activeTargetBudget,
      activePlan.actualUniqueAttendees,
    ),

    demoReachToDate,
    demoRegistrationsToDate,
    demoSpendToDate,
    demoDay1Attendees,
    demoDay2Attendees,
    demoBothDaysOverlap,
    demoUniqueAttendeesToDate,
    demoRegistrationConversionRate: registrationConversionRate(
      demoRegistrationsToDate,
      demoReachToDate,
    ),
    demoShowUpRate: demoShowUp,
    demoCostPerRegistration: costPerRegistration(demoSpendToDate, demoRegistrationsToDate),
    demoCostPerAttendee: costPerAttendee(demoSpendToDate, demoUniqueAttendeesToDate),
    demoCommittedBudgetUtilization: budgetUtilizationRatio(demoSpendToDate, committedBudget),
    demoTotalBudgetUtilization: budgetUtilizationRatio(demoSpendToDate, totalBudget),

    reachAchievement: targetAchievement(demoReachToDate, activePlan.uniqueReach),
    registrationAchievement: targetAchievement(demoRegistrationsToDate, activePlan.registrations),
    attendeeAchievement: targetAchievement(
      demoUniqueAttendeesToDate,
      activePlan.actualUniqueAttendees,
    ),
    budgetUtilizationAchievement: budgetUtilizationRatio(demoSpendToDate, activeTargetBudget),

    funnelDropOffReachToReg: Math.max(0, demoReachToDate - demoRegistrationsToDate),
    funnelDropOffRegToAttendee: Math.max(0, demoRegistrationsToDate - demoUniqueAttendeesToDate),

    easyRide: {
      totalRoutes: routes.length,
      activeRoutes: activeRouteList.length,
      totalBusesReserved: sum(routes.map((r) => r.busesReserved)),
      totalCapacity,
      totalReservations,
      verifiedShuttleAttendees,
      occupancyRate,
      estimatedActiveCost,
      estimatedTotalRouteCost,
      incrementalCostPerAttendee: easyRideIncrementalCpa,
      shouldActivate,
      recommendationReason,
    },

    tasksSummary: {
      total: tasks.length,
      todo: tasks.filter((t) => t.status === "todo").length,
      inProgress: tasks.filter((t) => t.status === "in_progress").length,
      done: tasks.filter((t) => t.status === "done").length,
      blocked: tasks.filter((t) => t.status === "blocked").length,
    },
  };
}
