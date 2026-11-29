import { formatCount, formatINR, formatPercent } from "@/data/format";
import {
  budgetUtilization,
  campaignCostPerAttendee,
  campaignCostPerRegistration,
  campaignRegistrationRate,
  campaignShowUpRate,
  campaignUniqueAttendees,
  deriveMetrics,
  registrationProgress,
  routeOccupancy,
  routeTotalCapacity,
  routeTotalCost,
} from "@/data/metrics";
import type { GrowthSnapshot, TaskPriority } from "@/data/types";

export interface AnalystChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface SuggestedTaskAction {
  title: string;
  campaignId: string;
  priority: TaskPriority;
  owner: string;
  dueDate: string;
  rationale: string;
}

export interface AnalystRequestPayload {
  question: string;
  history: AnalystChatTurn[];
  snapshot: GrowthSnapshot;
}

export type AnalystErrorCode =
  | "MISSING_API_KEY"
  | "INVALID_API_KEY"
  | "RATE_LIMIT"
  | "HIGH_DEMAND"
  | "TIMEOUT"
  | "ABORTED"
  | "INVALID_REQUEST"
  | "UPSTREAM_ERROR";

export type AnalystResponsePayload =
  | {
      ok: true;
      answer: string;
      modelUsed: string;
      suggestedTasks: SuggestedTaskAction[];
      latencyMs: number;
    }
  | {
      ok: false;
      errorCode: AnalystErrorCode;
      errorMessage: string;
      retryable: boolean;
    };

export interface AiStatusPayload {
  configured: boolean;
  primaryModel: string;
  fallbackModel: string;
}

/**
 * Compact, structured JSON context derived strictly from the current GrowthSnapshot
 * and centralized metrics engine so AI calculations match dashboard cards and charts.
 */
export function buildAnalystContextSummary(snapshot: GrowthSnapshot) {
  const metrics = deriveMetrics(snapshot);

  return {
    workspace: {
      productName: snapshot.event.productName,
      eventName: snapshot.event.eventName,
      city: snapshot.event.city,
      dataNotice: snapshot.event.dataNotice,
      isSyntheticDemoData: true,
      activeScenario: snapshot.activeScenario,
    },
    plans: {
      baseCase: {
        uniqueReach: snapshot.plan.uniqueReach,
        registrations: snapshot.plan.registrations,
        uniqueAttendees: snapshot.plan.actualUniqueAttendees,
        budgetINR: metrics.totalBudget,
        registrationRatePct: Number((metrics.registrationRate * 100).toFixed(1)),
        showUpRatePct: Number((metrics.showUpRate * 100).toFixed(1)),
        plannedCostPerRegistrationINR: Math.round(metrics.costPerRegistration),
        plannedCostPerAttendeeINR: Math.round(metrics.costPerAttendee),
      },
      stretchCase: {
        uniqueReach: snapshot.stretchPlan.uniqueReach,
        registrations: snapshot.stretchPlan.registrations,
        uniqueAttendees: snapshot.stretchPlan.actualUniqueAttendees,
        budgetINR: snapshot.stretchPlan.budget,
        registrationRatePct: Number(
          ((snapshot.stretchPlan.registrations / snapshot.stretchPlan.uniqueReach) * 100).toFixed(
            1,
          ),
        ),
        showUpRatePct: Number(
          (
            (snapshot.stretchPlan.actualUniqueAttendees / snapshot.stretchPlan.registrations) *
            100
          ).toFixed(1),
        ),
      },
    },
    currentDemoTotals: {
      uniqueReachToDate: metrics.demoReachToDate,
      registrationsToDate: metrics.demoRegistrationsToDate,
      day1CheckIns: metrics.demoDay1Attendees,
      day2CheckIns: metrics.demoDay2Attendees,
      repeatAttendeesBothDaysOverlap: metrics.demoBothDaysOverlap,
      deduplicatedUniqueAttendeesToDate: metrics.demoUniqueAttendeesToDate,
      spendToDateINR: metrics.demoSpendToDate,
      committedBudgetINR: metrics.committedBudget,
      conditionalReserveBudgetINR: metrics.reserveBudget,
      totalBudgetINR: metrics.totalBudget,
      registrationConversionRatePct: Number(
        (metrics.demoRegistrationConversionRate * 100).toFixed(2),
      ),
      showUpRatePct: Number((metrics.demoShowUpRate * 100).toFixed(2)),
      costPerRegistrationINR: Number(metrics.demoCostPerRegistration.toFixed(2)),
      costPerAttendeeINR: Number(metrics.demoCostPerAttendee.toFixed(2)),
      committedBudgetUtilizationPct: Number(
        (metrics.demoCommittedBudgetUtilization * 100).toFixed(1),
      ),
      totalBudgetUtilizationPct: Number((metrics.demoTotalBudgetUtilization * 100).toFixed(1)),
      targetAchievementPct: {
        reach: Number((metrics.reachAchievement * 100).toFixed(1)),
        registrations: Number((metrics.registrationAchievement * 100).toFixed(1)),
        uniqueAttendees: Number((metrics.attendeeAchievement * 100).toFixed(1)),
      },
      funnelDropOffs: {
        reachedNotRegistered: metrics.funnelDropOffReachToReg,
        registeredNotAttended: metrics.funnelDropOffRegToAttendee,
      },
    },
    campaigns: snapshot.campaigns.map((c) => {
      const uniqueAtt = campaignUniqueAttendees(c);
      return {
        id: c.id,
        strategyKey: c.strategyKey,
        name: c.name,
        status: c.status,
        owner: c.owner,
        budgetType: c.budgetType,
        plannedBudgetINR: c.plannedBudget,
        demoSpendToDateINR: c.demoSpendToDate,
        budgetUtilizationPct: Number((budgetUtilization(c) * 100).toFixed(1)),
        plannedRegistrations: c.plannedRegistrations,
        demoRegistrationsToDate: c.demoRegistrationsToDate,
        registrationTargetAchievementPct: Number((registrationProgress(c) * 100).toFixed(1)),
        demoReachToDate: c.demoReachToDate,
        demoRegistrationRatePct: Number((campaignRegistrationRate(c) * 100).toFixed(2)),
        demoDay1Attendees: c.demoDay1Attendees,
        demoDay2Attendees: c.demoDay2Attendees,
        demoBothDaysOverlap: c.demoBothDaysOverlap,
        demoUniqueAttendees: uniqueAtt,
        demoShowUpRatePct: Number((campaignShowUpRate(c) * 100).toFixed(1)),
        demoCostPerRegistrationINR: Number(campaignCostPerRegistration(c).toFixed(2)),
        demoCostPerAttendeeINR: Number(campaignCostPerAttendee(c).toFixed(2)),
      };
    }),
    easyRide: {
      summary: {
        totalRoutes: metrics.easyRide.totalRoutes,
        activeRoutes: metrics.easyRide.activeRoutes,
        totalBusesReserved: metrics.easyRide.totalBusesReserved,
        totalCapacity: metrics.easyRide.totalCapacity,
        totalReservations: metrics.easyRide.totalReservations,
        occupancyRatePct: Number((metrics.easyRide.occupancyRate * 100).toFixed(1)),
        verifiedShuttleAttendees: metrics.easyRide.verifiedShuttleAttendees,
        estimatedActiveCostINR: metrics.easyRide.estimatedActiveCost,
        estimatedTotalRouteCostINR: metrics.easyRide.estimatedTotalRouteCost,
        incrementalCostPerAttendeeINR: Number(
          metrics.easyRide.incrementalCostPerAttendee.toFixed(2),
        ),
        shouldActivate: metrics.easyRide.shouldActivate,
        recommendationReason: metrics.easyRide.recommendationReason,
      },
      routes: snapshot.demoStrategyDetails.easyRideRoutes.map((r) => ({
        id: r.id,
        routeName: r.routeName,
        clusterOrHub: r.clusterOrHub,
        busesReserved: r.busesReserved,
        totalCapacity: routeTotalCapacity(r),
        demoReservations: r.demoReservations,
        occupancyPct: Number((routeOccupancy(r) * 100).toFixed(1)),
        totalEstimatedCostINR: routeTotalCost(r),
        demoVerifiedShuttleAttendees: r.demoVerifiedShuttleAttendees,
        active: r.active,
      })),
    },
    strategyHighlights: {
      collegesCount: snapshot.demoStrategyDetails.collegePassports.length,
      topColleges: snapshot.demoStrategyDetails.collegePassports.slice(0, 3).map((cp) => ({
        college: cp.collegeName,
        code: cp.code,
        regs: cp.demoRegistrations,
        attendees: cp.demoAttendees,
      })),
      crewPassTiers: snapshot.demoStrategyDetails.crewPassGroups.map((g) => ({
        code: g.referralCode,
        crewSize: g.crewSize,
        regs: g.demoRegistrations,
        attendees: g.demoAttendees,
      })),
      liveFomoUpdates: snapshot.demoStrategyDetails.liveFomoUpdates.map((u) => ({
        channel: u.channel,
        segment: u.audienceSegment,
        engagementPct: Math.round(u.demoEngagementRate * 100),
        attendanceLiftPct: Math.round(u.demoAttendanceLift * 100),
      })),
      pgOutreachPolicy:
        "Cooperative community outreach only — DO NOT recommend PG-vs-PG competitions.",
      pgClustersCount: snapshot.demoStrategyDetails.pgOutreachGroups.length,
    },
    tasksSummary: metrics.tasksSummary,
    existingTasks: snapshot.tasks.slice(0, 12).map((t) => ({
      campaignId: t.campaignId,
      title: t.title,
      owner: t.owner,
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate,
    })),
  };
}

export interface EvidenceSignal {
  id: string;
  category: "top-performer" | "efficiency-risk" | "funnel" | "easyride";
  title: string;
  metricBadge: string;
  detail: string;
  suggestedTask: SuggestedTaskAction;
}

/** Deterministic evidence-based insights derived strictly from current snapshot data. */
export function buildEvidenceSignals(snapshot: GrowthSnapshot): EvidenceSignal[] {
  const metrics = deriveMetrics(snapshot);
  const activeWithSpend = snapshot.campaigns.filter(
    (c) => c.demoSpendToDate > 0 && c.demoRegistrationsToDate > 0,
  );

  const sortedByCpa = [...activeWithSpend].sort(
    (a, b) => campaignCostPerAttendee(a) - campaignCostPerAttendee(b),
  );
  const bestCampaign = sortedByCpa[0];
  const highestCpaCampaign = sortedByCpa[sortedByCpa.length - 1];

  const signals: EvidenceSignal[] = [];

  if (bestCampaign) {
    signals.push({
      id: "sig-best",
      category: "top-performer",
      title: `Scale ${bestCampaign.name}`,
      metricBadge: `CPA ${formatINR(campaignCostPerAttendee(bestCampaign))} · Show-up ${formatPercent(campaignShowUpRate(bestCampaign))}`,
      detail: `${bestCampaign.name} delivers the lowest cost per unique attendee (${formatINR(campaignCostPerAttendee(bestCampaign))}) and ${formatCount(campaignUniqueAttendees(bestCampaign))} deduplicated attendees from ${formatCount(bestCampaign.demoRegistrationsToDate)} registrations.`,
      suggestedTask: {
        title: `Expand ${bestCampaign.name} allocation and top-performing referral codes`,
        campaignId: bestCampaign.id,
        priority: "high",
        owner: bestCampaign.owner,
        dueDate: "2025-12-06",
        rationale: `Lowest CPA at ${formatINR(campaignCostPerAttendee(bestCampaign))} and ${formatPercent(campaignShowUpRate(bestCampaign))} show-up rate.`,
      },
    });
  }

  if (highestCpaCampaign && highestCpaCampaign.id !== bestCampaign?.id) {
    signals.push({
      id: "sig-risk",
      category: "efficiency-risk",
      title: `Optimize ${highestCpaCampaign.name} conversion`,
      metricBadge: `CPA ${formatINR(campaignCostPerAttendee(highestCpaCampaign))} · Show-up ${formatPercent(campaignShowUpRate(highestCpaCampaign))}`,
      detail: `${highestCpaCampaign.name} currently has the highest CPA (${formatINR(campaignCostPerAttendee(highestCpaCampaign))}) and ${formatPercent(campaignShowUpRate(highestCpaCampaign))} show-up rate. Shift effort toward unarrived registrant reminders rather than cold reach.`,
      suggestedTask: {
        title: `Refocus ${highestCpaCampaign.name} on unarrived registrant arrival reminders`,
        campaignId: highestCpaCampaign.id,
        priority: "high",
        owner: highestCpaCampaign.owner,
        dueDate: "2025-12-05",
        rationale: `Highest CPA (${formatINR(campaignCostPerAttendee(highestCpaCampaign))}) and lowest show-up (${formatPercent(campaignShowUpRate(highestCpaCampaign))}).`,
      },
    });
  }

  const dropOffReg = metrics.funnelDropOffReachToReg;
  const dropOffShow = metrics.funnelDropOffRegToAttendee;
  signals.push({
    id: "sig-funnel",
    category: "funnel",
    title:
      metrics.demoRegistrationConversionRate < metrics.activeTargetRegistrationRate
        ? "Top-of-funnel registration rate below target"
        : "Focus on registration-to-attendance show-up",
    metricBadge: `Reg ${formatPercent(metrics.demoRegistrationConversionRate)} vs ${formatPercent(metrics.activeTargetRegistrationRate)} · Show-up ${formatPercent(metrics.demoShowUpRate)}`,
    detail: `In demo tracking, ${formatCount(dropOffReg)} reached users did not register (${formatPercent(1 - metrics.demoRegistrationConversionRate)} drop-off) and ${formatCount(dropOffShow)} registrants have not checked in yet across Day 1/Day 2.`,
    suggestedTask: {
      title: "Send 48-hour Day 1 check-in & line-up reminder to registered non-attendees",
      campaignId: "live-fomo-feed",
      priority: "medium",
      owner: "Meera Iyer",
      dueDate: "2025-12-06",
      rationale: `${formatCount(dropOffShow)} registered attendees in funnel drop-off between registration and attendance.`,
    },
  });

  const highDemandRoutes = snapshot.demoStrategyDetails.easyRideRoutes.filter(
    (r) => routeOccupancy(r) >= 0.7,
  );
  signals.push({
    id: "sig-easyride",
    category: "easyride",
    title:
      metrics.easyRide.activeRoutes > 0
        ? "Monitor active EasyRide shuttle ROI"
        : highDemandRoutes.length > 0
          ? "Selectively activate high-demand EasyRide routes"
          : "Keep EasyRide reserve on conditional hold",
    metricBadge: `${formatPercent(metrics.easyRide.occupancyRate)} overall fill · ${highDemandRoutes.length}/${metrics.easyRide.totalRoutes} routes >=70%`,
    detail: metrics.easyRide.recommendationReason,
    suggestedTask: {
      title:
        highDemandRoutes.length > 0
          ? `Confirm bus vendor dispatch only for ${highDemandRoutes.map((r) => r.routeName).join(" & ")}`
          : "Re-evaluate EasyRide shuttle reservations 72h prior to Day 1",
      campaignId: "campusfest-easyride",
      priority: "high",
      owner: "Siddharth Kulkarni",
      dueDate: "2025-12-05",
      rationale: metrics.easyRide.recommendationReason,
    },
  });

  return signals;
}
