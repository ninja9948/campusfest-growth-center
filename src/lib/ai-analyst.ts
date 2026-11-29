import { createServerFn } from "@tanstack/react-start";

import type { AiStatusPayload, AnalystRequestPayload, AnalystResponsePayload } from "./ai-context";
import type { GrowthSnapshot } from "@/data/types";

function validateAnalystInput(input: unknown): AnalystRequestPayload {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid analyst request payload");
  }
  const raw = input as Record<string, unknown>;
  const question = typeof raw["question"] === "string" ? raw["question"].trim().slice(0, 2000) : "";
  if (!question) {
    throw new Error("Question is required");
  }

  const rawHistory = Array.isArray(raw["history"]) ? raw["history"].slice(-20) : [];
  const history = rawHistory
    .filter((item): item is { role: "user" | "assistant"; content: string } => {
      if (!item || typeof item !== "object") return false;
      const turn = item as Record<string, unknown>;
      return (
        (turn["role"] === "user" || turn["role"] === "assistant") &&
        typeof turn["content"] === "string"
      );
    })
    .map((turn) => ({
      role: turn.role,
      content: turn.content.slice(0, 4000),
    }));

  const snapshot = raw["snapshot"] as GrowthSnapshot | undefined;
  if (!snapshot || typeof snapshot !== "object" || !Array.isArray(snapshot.campaigns)) {
    throw new Error("Valid growth snapshot is required");
  }

  return { question, history, snapshot };
}

export const getAiAnalystStatusFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<AiStatusPayload> => {
    const { getAiAnalystStatus } = await import("./ai-analyst.server");
    return getAiAnalystStatus();
  },
);

export const askAiAnalystFn = createServerFn({ method: "POST" })
  .validator(validateAnalystInput)
  .handler(async ({ data }): Promise<AnalystResponsePayload> => {
    const { runAiAnalystQuery } = await import("./ai-analyst.server");
    return runAiAnalystQuery(data);
  });
