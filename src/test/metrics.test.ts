import { describe, expect, it } from "vitest";

import { demoSnapshot } from "@/data/demo-data";
import { formatINR, formatPercent } from "@/data/format";
import { deriveMetrics } from "@/data/metrics";

describe("growth metrics", () => {
  const metrics = deriveMetrics(demoSnapshot);

  it("totals the five campaign budgets to ₹6,00,000", () => {
    expect(demoSnapshot.campaigns).toHaveLength(5);
    expect(formatINR(metrics.totalBudget)).toBe("₹6,00,000");
  });

  it("derives an 8% registration rate and a 75% show-up rate", () => {
    expect(formatPercent(metrics.registrationRate)).toBe("8%");
    expect(formatPercent(metrics.showUpRate)).toBe("75%");
  });

  it("derives ₹75 per registration and ₹100 per attendee", () => {
    expect(formatINR(metrics.costPerRegistration)).toBe("₹75");
    expect(formatINR(metrics.costPerAttendee)).toBe("₹100");
  });

  it("splits planned registrations across campaigns without exceeding the plan", () => {
    const planned = demoSnapshot.campaigns.reduce((t, c) => t + c.plannedRegistrations, 0);
    expect(planned).toBe(demoSnapshot.plan.registrations);
  });
});
