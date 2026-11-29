import { demoSnapshot } from "./demo-data";
import { deriveMetrics, type GrowthMetrics } from "./metrics";
import type { GrowthSnapshot } from "./types";

export type DataSource = "demo" | "live";

export interface GrowthData {
  source: DataSource;
  snapshot: GrowthSnapshot;
  metrics: GrowthMetrics;
}

/**
 * The one place screens get their data from.
 * To connect a real backend later, replace the body of this function
 * (and switch `source` to "live"); components stay unchanged.
 */
export function getGrowthData(): GrowthData {
  return {
    source: "demo",
    snapshot: demoSnapshot,
    metrics: deriveMetrics(demoSnapshot),
  };
}

export function useGrowthData(): GrowthData {
  return getGrowthData();
}
