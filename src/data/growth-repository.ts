import { useEffect, useSyncExternalStore } from "react";

import { demoSnapshot } from "./demo-data";
import { deriveMetrics, type GrowthMetrics } from "./metrics";
import type {
  ActivityItem,
  Campaign,
  CampaignTask,
  EasyRideRouteRow,
  EventInfo,
  FunnelPlan,
  GrowthSnapshot,
  ScenarioKey,
  StretchPlan,
} from "./types";

export type DataSource = "demo" | "live";

export interface GrowthData {
  source: DataSource;
  snapshot: GrowthSnapshot;
  metrics: GrowthMetrics;
  hydrated: boolean;
}

const STORAGE_KEY = "risa_growth_center_snapshot_v1";

function cloneSnapshot(source: GrowthSnapshot): GrowthSnapshot {
  return JSON.parse(JSON.stringify(source)) as GrowthSnapshot;
}

function mergeWithBaseline(raw: unknown): GrowthSnapshot {
  const base = cloneSnapshot(demoSnapshot);
  if (!raw || typeof raw !== "object") return base;
  const candidate = raw as Partial<GrowthSnapshot>;

  return {
    ...base,
    event: { ...base.event, ...(candidate.event ?? {}) },
    activeScenario: candidate.activeScenario === "stretch" ? "stretch" : "base",
    plan: { ...base.plan, ...(candidate.plan ?? {}) },
    stretchPlan: { ...base.stretchPlan, ...(candidate.stretchPlan ?? {}) },
    demoProgress: { ...base.demoProgress, ...(candidate.demoProgress ?? {}) },
    campaigns: Array.isArray(candidate.campaigns)
      ? candidate.campaigns.map((c, idx) => ({
          ...(base.campaigns[idx] ?? base.campaigns[0]!),
          ...c,
        }))
      : base.campaigns,
    tasks: Array.isArray(candidate.tasks) ? candidate.tasks : base.tasks,
    activity: Array.isArray(candidate.activity) ? candidate.activity : base.activity,
    demoDailyTrends: Array.isArray(candidate.demoDailyTrends)
      ? candidate.demoDailyTrends
      : base.demoDailyTrends,
    demoStrategyDetails: {
      collegePassports: Array.isArray(candidate.demoStrategyDetails?.collegePassports)
        ? candidate.demoStrategyDetails.collegePassports
        : base.demoStrategyDetails.collegePassports,
      crewPassGroups: Array.isArray(candidate.demoStrategyDetails?.crewPassGroups)
        ? candidate.demoStrategyDetails.crewPassGroups
        : base.demoStrategyDetails.crewPassGroups,
      liveFomoUpdates: Array.isArray(candidate.demoStrategyDetails?.liveFomoUpdates)
        ? candidate.demoStrategyDetails.liveFomoUpdates
        : base.demoStrategyDetails.liveFomoUpdates,
      pgOutreachGroups: Array.isArray(candidate.demoStrategyDetails?.pgOutreachGroups)
        ? candidate.demoStrategyDetails.pgOutreachGroups
        : base.demoStrategyDetails.pgOutreachGroups,
      easyRideRoutes: Array.isArray(candidate.demoStrategyDetails?.easyRideRoutes)
        ? candidate.demoStrategyDetails.easyRideRoutes
        : base.demoStrategyDetails.easyRideRoutes,
    },
  };
}

let currentSnapshot: GrowthSnapshot = cloneSnapshot(demoSnapshot);
let currentMetrics: GrowthMetrics = deriveMetrics(currentSnapshot);
let currentState: GrowthData = {
  source: "demo",
  snapshot: currentSnapshot,
  metrics: currentMetrics,
  hydrated: false,
};

const listeners = new Set<() => void>();
let storageListenerAttached = false;

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function commitSnapshot(next: GrowthSnapshot, persist = true) {
  const synced: GrowthSnapshot = {
    ...next,
    demoProgress: {
      uniqueReachToDate: next.campaigns.reduce((sum, c) => sum + c.demoReachToDate, 0),
      attendeesToDate: deriveMetrics(next).demoUniqueAttendeesToDate,
    },
  };
  currentSnapshot = synced;
  currentMetrics = deriveMetrics(synced);
  currentState = {
    source: "demo",
    snapshot: synced,
    metrics: currentMetrics,
    hydrated: true,
  };

  if (persist && typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(synced));
    } catch {
      // Ignore storage quota errors in restricted browsing contexts.
    }
  }

  emit();
}

export function hydrateGrowthStore(): void {
  if (typeof window === "undefined") return;

  if (!storageListenerAttached) {
    storageListenerAttached = true;
    window.addEventListener("storage", (event) => {
      if (event.key === STORAGE_KEY) {
        try {
          const parsed = event.newValue ? JSON.parse(event.newValue) : null;
          commitSnapshot(mergeWithBaseline(parsed), false);
        } catch {
          // Ignore malformed external storage payloads.
        }
      }
    });
  }

  if (currentState.hydrated) return;

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      commitSnapshot(mergeWithBaseline(JSON.parse(saved)), false);
      return;
    }
  } catch {
    // Fall back to baseline demo snapshot.
  }

  currentState = {
    ...currentState,
    hydrated: true,
  };
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const serverSnapshotCache: GrowthData = {
  source: "demo",
  snapshot: demoSnapshot,
  metrics: deriveMetrics(demoSnapshot),
  hydrated: false,
};

function getClientSnapshot(): GrowthData {
  return currentState;
}

function getServerSnapshot(): GrowthData {
  return serverSnapshotCache;
}

/**
 * The one place screens get their data from.
 * To connect a real backend later, replace the backing store here; components stay unchanged.
 */
export function getGrowthData(): GrowthData {
  return currentState;
}

export function useGrowthData(): GrowthData {
  const state = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  useEffect(() => {
    hydrateGrowthStore();
  }, []);

  return state;
}

function prependActivity(
  snapshot: GrowthSnapshot,
  entry: Omit<ActivityItem, "id" | "when">,
): ActivityItem[] {
  const item: ActivityItem = {
    ...entry,
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    when: "Just now",
  };
  return [item, ...snapshot.activity].slice(0, 20);
}

function slugifyId(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${base || "campaign"}-${Math.random().toString(36).slice(2, 6)}`;
}

export const growthActions = {
  setScenario(activeScenario: ScenarioKey) {
    commitSnapshot({ ...currentSnapshot, activeScenario });
  },

  updateEventInfo(patch: Partial<EventInfo>) {
    commitSnapshot({
      ...currentSnapshot,
      event: { ...currentSnapshot.event, ...patch },
    });
  },

  updatePlans(patch: { plan?: Partial<FunnelPlan>; stretchPlan?: Partial<StretchPlan> }) {
    commitSnapshot({
      ...currentSnapshot,
      plan: patch.plan ? { ...currentSnapshot.plan, ...patch.plan } : currentSnapshot.plan,
      stretchPlan: patch.stretchPlan
        ? { ...currentSnapshot.stretchPlan, ...patch.stretchPlan }
        : currentSnapshot.stretchPlan,
    });
  },

  createCampaign(input: Omit<Campaign, "id"> & { id?: string }): Campaign {
    const campaign: Campaign = {
      ...input,
      id: input.id && input.id.trim() ? input.id.trim() : slugifyId(input.name),
    };
    commitSnapshot({
      ...currentSnapshot,
      campaigns: [...currentSnapshot.campaigns, campaign],
      activity: prependActivity(currentSnapshot, {
        campaignId: campaign.id,
        title: `Campaign created: ${campaign.name}`,
        detail: `Budget ₹${campaign.plannedBudget.toLocaleString("en-IN")} · Target ${campaign.plannedRegistrations.toLocaleString("en-US")} registrations · Owner ${campaign.owner}`,
        kind: "launch",
      }),
    });
    return campaign;
  },

  updateCampaign(id: string, patch: Partial<Campaign>) {
    const existing = currentSnapshot.campaigns.find((c) => c.id === id);
    if (!existing) return;

    const updated = { ...existing, ...patch, id };
    const statusChanged = patch.status && patch.status !== existing.status;
    const budgetChanged =
      patch.plannedBudget !== undefined && patch.plannedBudget !== existing.plannedBudget;

    commitSnapshot({
      ...currentSnapshot,
      campaigns: currentSnapshot.campaigns.map((c) => (c.id === id ? updated : c)),
      activity: prependActivity(currentSnapshot, {
        campaignId: id,
        title: statusChanged
          ? `Status updated: ${updated.name} -> ${updated.status}`
          : budgetChanged
            ? `Budget updated: ${updated.name}`
            : `Campaign updated: ${updated.name}`,
        detail: `Spend ₹${updated.demoSpendToDate.toLocaleString("en-IN")} / ₹${updated.plannedBudget.toLocaleString("en-IN")} · ${updated.demoRegistrationsToDate.toLocaleString("en-US")} registrations`,
        kind: budgetChanged ? "budget" : "review",
      }),
    });
  },

  deleteCampaign(id: string) {
    const existing = currentSnapshot.campaigns.find((c) => c.id === id);
    if (!existing) return;
    commitSnapshot({
      ...currentSnapshot,
      campaigns: currentSnapshot.campaigns.filter((c) => c.id !== id),
      tasks: currentSnapshot.tasks.filter((t) => t.campaignId !== id),
      activity: prependActivity(currentSnapshot, {
        campaignId: id,
        title: `Campaign removed: ${existing.name}`,
        detail: "Campaign and its linked tasks were removed from the workspace.",
        kind: "review",
      }),
    });
  },

  createTask(input: Omit<CampaignTask, "id" | "createdAt">): CampaignTask {
    const task: CampaignTask = {
      ...input,
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    commitSnapshot({
      ...currentSnapshot,
      tasks: [task, ...currentSnapshot.tasks],
      activity: prependActivity(currentSnapshot, {
        campaignId: task.campaignId,
        title: `Task added: ${task.title}`,
        detail: `Assigned to ${task.owner} · Due ${task.dueDate}${task.source === "ai-recommendation" ? " · From AI Analyst" : ""}`,
        kind: "task",
      }),
    });
    return task;
  },

  updateTask(id: string, patch: Partial<CampaignTask>) {
    const existing = currentSnapshot.tasks.find((t) => t.id === id);
    if (!existing) return;
    const updated = { ...existing, ...patch, id };
    commitSnapshot({
      ...currentSnapshot,
      tasks: currentSnapshot.tasks.map((t) => (t.id === id ? updated : t)),
      activity:
        patch.status && patch.status !== existing.status
          ? prependActivity(currentSnapshot, {
              campaignId: updated.campaignId,
              title: `Task ${updated.status.replace("_", " ")}: ${updated.title}`,
              detail: `Owner: ${updated.owner}`,
              kind: "task",
            })
          : currentSnapshot.activity,
    });
  },

  deleteTask(id: string) {
    commitSnapshot({
      ...currentSnapshot,
      tasks: currentSnapshot.tasks.filter((t) => t.id !== id),
    });
  },

  toggleEasyRideRoute(routeId: string, active: boolean) {
    const routes = currentSnapshot.demoStrategyDetails.easyRideRoutes.map((route) => {
      if (route.id !== routeId) return route;
      const estimatedVerified =
        active && route.demoVerifiedShuttleAttendees === 0
          ? Math.round(route.demoReservations * 0.85)
          : active
            ? route.demoVerifiedShuttleAttendees
            : 0;
      return {
        ...route,
        active,
        demoVerifiedShuttleAttendees: estimatedVerified,
      };
    });

    const activeRoutes = routes.filter((r) => r.active);
    const activeCost = activeRoutes.reduce(
      (sum, r) => sum + r.busesReserved * r.estimatedCostPerBus,
      0,
    );
    const verifiedTotal = activeRoutes.reduce((sum, r) => sum + r.demoVerifiedShuttleAttendees, 0);

    const campaigns = currentSnapshot.campaigns.map((campaign) => {
      if (campaign.strategyKey !== "campusfest-easyride") return campaign;
      return {
        ...campaign,
        status: activeRoutes.length > 0 ? ("active" as const) : ("conditional-hold" as const),
        demoSpendToDate: activeCost,
        demoDay1Attendees: Math.round(verifiedTotal * 0.55),
        demoDay2Attendees: Math.round(verifiedTotal * 0.55),
        demoBothDaysOverlap: Math.round(verifiedTotal * 0.1),
      };
    });

    const toggled = routes.find((r) => r.id === routeId);
    commitSnapshot({
      ...currentSnapshot,
      campaigns,
      demoStrategyDetails: {
        ...currentSnapshot.demoStrategyDetails,
        easyRideRoutes: routes,
      },
      activity: prependActivity(currentSnapshot, {
        campaignId: "campusfest-easyride",
        title: `${active ? "Activated" : "Paused"} shuttle route: ${toggled?.routeName ?? routeId}`,
        detail:
          activeRoutes.length > 0
            ? `${activeRoutes.length} route(s) active · Est. shuttle cost ₹${activeCost.toLocaleString("en-IN")}`
            : "All EasyRide routes paused; reserve returned to conditional hold.",
        kind: "budget",
      }),
    });
  },

  updateEasyRideRoute(routeId: string, patch: Partial<EasyRideRouteRow>) {
    const routes = currentSnapshot.demoStrategyDetails.easyRideRoutes.map((r) =>
      r.id === routeId ? { ...r, ...patch, id: routeId } : r,
    );
    commitSnapshot({
      ...currentSnapshot,
      demoStrategyDetails: {
        ...currentSnapshot.demoStrategyDetails,
        easyRideRoutes: routes,
      },
    });
  },

  resetDemoData() {
    const fresh = cloneSnapshot(demoSnapshot);
    commitSnapshot(fresh, true);
  },

  importSnapshot(raw: unknown) {
    commitSnapshot(mergeWithBaseline(raw), true);
  },
};
