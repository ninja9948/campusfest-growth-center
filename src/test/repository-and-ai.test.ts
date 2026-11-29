import { beforeEach, describe, expect, it } from "vitest";

import { demoSnapshot } from "@/data/demo-data";
import { getGrowthData, growthActions, hydrateGrowthStore } from "@/data/growth-repository";
import { deriveMetrics } from "@/data/metrics";
import { runAiAnalystQuery } from "@/lib/ai-analyst.server";
import { buildAnalystContextSummary, buildEvidenceSignals } from "@/lib/ai-context";

describe("growth repository persistence and mutations", () => {
  beforeEach(() => {
    window.localStorage.clear();
    growthActions.resetDemoData();
    hydrateGrowthStore();
  });

  it("creates, updates, and persists campaigns across localStorage", () => {
    const created = growthActions.createCampaign({
      name: "Tech Club Hackathon Promo",
      shortName: "Hackathon",
      strategyKey: "custom",
      channel: "Developer clubs",
      owner: "Devika",
      status: "active",
      summary: "Joint promo with Bengaluru coding clubs.",
      plannedBudget: 40_000,
      budgetType: "committed",
      plannedRegistrations: 400,
      demoReachToDate: 5_000,
      demoRegistrationsToDate: 300,
      demoSpendToDate: 20_000,
      demoDay1Attendees: 150,
      demoDay2Attendees: 120,
      demoBothDaysOverlap: 50,
    });

    const data = getGrowthData();
    expect(data.snapshot.campaigns.some((c) => c.id === created.id)).toBe(true);
    expect(data.metrics.demoRegistrationsToDate).toBe(4_460);
    expect(data.metrics.demoUniqueAttendeesToDate).toBe(3_400);

    const stored = window.localStorage.getItem("risa_growth_center_snapshot_v1");
    expect(stored).toContain("Tech Club Hackathon Promo");
  });

  it("creates tasks and updates task status", () => {
    const task = growthActions.createTask({
      campaignId: "crewpass",
      title: "Send CrewPass leaderboard update",
      owner: "Rohan Menon",
      dueDate: "2025-12-06",
      status: "todo",
      priority: "high",
      source: "ai-recommendation",
    });

    expect(getGrowthData().snapshot.tasks[0]?.id).toBe(task.id);

    growthActions.updateTask(task.id, { status: "done" });
    const updated = getGrowthData().snapshot.tasks.find((t) => t.id === task.id);
    expect(updated?.status).toBe("done");
  });

  it("updates EasyRide metrics when a shuttle route is activated", () => {
    const before = getGrowthData();
    expect(before.metrics.easyRide.activeRoutes).toBe(0);
    expect(before.metrics.easyRide.estimatedActiveCost).toBe(0);

    growthActions.toggleEasyRideRoute("er1", true);

    const after = getGrowthData();
    expect(after.metrics.easyRide.activeRoutes).toBe(1);
    expect(after.metrics.easyRide.estimatedActiveCost).toBe(28_000);
    expect(after.metrics.easyRide.verifiedShuttleAttendees).toBeGreaterThan(0);
    expect(after.metrics.demoSpendToDate).toBe(before.metrics.demoSpendToDate + 28_000);
  });

  it("keeps AI context calculations identical to dashboard metrics", () => {
    const data = getGrowthData();
    const metrics = deriveMetrics(data.snapshot);
    const context = buildAnalystContextSummary(data.snapshot);
    const signals = buildEvidenceSignals(data.snapshot);

    expect(context.currentDemoTotals.registrationsToDate).toBe(metrics.demoRegistrationsToDate);
    expect(context.currentDemoTotals.deduplicatedUniqueAttendeesToDate).toBe(
      metrics.demoUniqueAttendeesToDate,
    );
    expect(context.currentDemoTotals.spendToDateINR).toBe(metrics.demoSpendToDate);
    expect(signals.length).toBeGreaterThanOrEqual(3);
  });

  it("returns structured MISSING_API_KEY error instead of crashing when GEMINI_API_KEY is unset", async () => {
    const prevKey = process.env["GEMINI_API_KEY"];
    delete process.env["GEMINI_API_KEY"];
    try {
      const result = await runAiAnalystQuery({
        question: "Which campaign has the lowest CPA?",
        history: [],
        snapshot: demoSnapshot,
      });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errorCode).toBe("MISSING_API_KEY");
        expect(result.retryable).toBe(false);
      }
    } finally {
      if (prevKey !== undefined) {
        process.env["GEMINI_API_KEY"] = prevKey;
      }
    }
  });
});
