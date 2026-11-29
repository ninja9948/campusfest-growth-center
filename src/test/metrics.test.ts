import { describe, expect, it } from "vitest";

import { demoSnapshot } from "@/data/demo-data";
import { formatINR, formatPercent } from "@/data/format";
import {
  budgetUtilizationRatio,
  costPerAttendee,
  costPerRegistration,
  deduplicateAttendees,
  deriveMetrics,
  incrementalCostPerAttendee,
  registrationConversionRate,
  showUpRate,
  shuttleOccupancy,
  targetAchievement,
} from "@/data/metrics";

describe("growth metrics", () => {
  const metrics = deriveMetrics(demoSnapshot);

  it("totals the five campaign budgets to ₹6,00,000", () => {
    expect(demoSnapshot.campaigns).toHaveLength(5);
    expect(formatINR(metrics.totalBudget)).toBe("₹6,00,000");
    expect(formatINR(metrics.committedBudget)).toBe("₹4,20,000");
    expect(formatINR(metrics.reserveBudget)).toBe("₹1,80,000");
  });

  it("derives an 8% registration rate and a 75% show-up rate for base plan", () => {
    expect(formatPercent(metrics.registrationRate)).toBe("8%");
    expect(formatPercent(metrics.showUpRate)).toBe("75%");
  });

  it("derives ₹75 per registration and ₹100 per attendee for base plan", () => {
    expect(formatINR(metrics.costPerRegistration)).toBe("₹75");
    expect(formatINR(metrics.costPerAttendee)).toBe("₹100");
  });

  it("splits planned registrations across campaigns without exceeding the plan", () => {
    const planned = demoSnapshot.campaigns.reduce((t, c) => t + c.plannedRegistrations, 0);
    expect(planned).toBe(demoSnapshot.plan.registrations);
  });

  it("deduplicates Day 1 and Day 2 attendees accurately", () => {
    expect(deduplicateAttendees(2120, 1990, 930)).toBe(3180);
    expect(deduplicateAttendees(100, 80, 150)).toBe(100);
    expect(metrics.demoUniqueAttendeesToDate).toBe(3180);
  });

  it("computes reusable rate, cost, utilization, achievement, and occupancy helpers", () => {
    expect(registrationConversionRate(8000, 100000)).toBeCloseTo(0.08);
    expect(showUpRate(6000, 8000)).toBeCloseTo(0.75);
    expect(costPerRegistration(600000, 8000)).toBe(75);
    expect(costPerAttendee(600000, 6000)).toBe(100);
    expect(incrementalCostPerAttendee(28000, 63)).toBeCloseTo(444.44, 1);
    expect(budgetUtilizationRatio(244500, 420000)).toBeCloseTo(0.5821, 3);
    expect(targetAchievement(4160, 8000)).toBeCloseTo(0.52);
    expect(shuttleOccupancy(74, 90)).toBeCloseTo(0.8222, 3);
    expect(costPerAttendee(1000, 0)).toBe(0);
  });

  it("switches targets cleanly between base and stretch scenarios", () => {
    const stretchMetrics = deriveMetrics({
      ...demoSnapshot,
      activeScenario: "stretch",
    });
    expect(stretchMetrics.activeTargetReach).toBe(125_000);
    expect(stretchMetrics.activeTargetRegistrations).toBe(10_000);
    expect(stretchMetrics.activeTargetAttendees).toBe(8_000);
    expect(stretchMetrics.activeTargetBudget).toBe(800_000);
    expect(formatPercent(stretchMetrics.activeTargetShowUpRate)).toBe("80%");
  });
});
