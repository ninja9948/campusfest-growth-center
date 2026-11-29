import { GoogleGenAI, type Interactions } from "@google/genai";

import {
  buildAnalystContextSummary,
  type AiStatusPayload,
  type AnalystErrorCode,
  type AnalystRequestPayload,
  type AnalystResponsePayload,
  type SuggestedTaskAction,
} from "./ai-context";
import type { TaskPriority } from "@/data/types";

export const PRIMARY_GEMINI_MODEL = "gemini-3.8-flash";
export const FALLBACK_GEMINI_MODEL = "gemini-3.5-flash-lite";

const REQUEST_TIMEOUT_MS = 25_000;
const MAX_HISTORY_TURNS = 10;
const MAX_TURN_CHARS = 1_500;

function readServerGeminiApiKey(): string | null {
  const env = typeof process !== "undefined" ? process.env : undefined;
  const key = env?.["GEMINI_API_KEY"]?.trim();
  return key && key.length > 0 ? key : null;
}

export function getAiAnalystStatus(): AiStatusPayload {
  return {
    configured: Boolean(readServerGeminiApiKey()),
    primaryModel: PRIMARY_GEMINI_MODEL,
    fallbackModel: FALLBACK_GEMINI_MODEL,
  };
}

function buildSystemInstruction(payload: AnalystRequestPayload): string {
  const contextJson = JSON.stringify(buildAnalystContextSummary(payload.snapshot));
  return [
    "You are the RISA Growth Center AI Growth Analyst for CampusFest 2025 in Bengaluru, India.",
    "Your job is to help the growth team evaluate attendee acquisition, campaign ROI, funnel drop-offs, target pace, and EasyRide shuttle activation.",
    "",
    "STRICT GROUNDING & ACCURACY RULES:",
    "1. Answer ONLY using the current workspace JSON data below. Never invent event records, attendee counts, or campaign figures.",
    "2. Clearly state that current workspace figures are synthetic demo/planning data (not real event results) whenever citing them.",
    "3. If a requested metric or breakdown is unavailable in the JSON, explicitly state that it is unavailable rather than estimating.",
    "4. Show brief, transparent math matching the workspace metrics (INR formatted like ₹6,00,000; deduplicated unique attendees = Day 1 + Day 2 - Both-Days Overlap; EasyRide is a conditional reserve, not automatic spend).",
    "5. For PG Community Outreach, NEVER suggest PG-vs-PG competitions (cooperative local outreach only).",
    "6. When recommending actions, you may include up to 3 concrete suggestedTasks linked to valid campaign ids from the JSON so the user can convert them into tracked tasks after confirmation.",
    "",
    "LIVE WORKSPACE DATA (JSON):",
    contextJson,
  ].join("\n");
}

function buildInteractionSteps(payload: AnalystRequestPayload): Interactions.Step[] {
  const recentHistory = payload.history.slice(-MAX_HISTORY_TURNS);
  const steps: Interactions.Step[] = [];

  for (const turn of recentHistory) {
    const trimmed = turn.content.trim().slice(0, MAX_TURN_CHARS);
    if (!trimmed) continue;
    if (turn.role === "user") {
      steps.push({
        type: "user_input",
        content: [{ type: "text", text: trimmed }],
      });
    } else {
      steps.push({
        type: "model_output",
        content: [{ type: "text", text: trimmed }],
      });
    }
  }

  steps.push({
    type: "user_input",
    content: [{ type: "text", text: payload.question.trim().slice(0, MAX_TURN_CHARS) }],
  });

  return steps;
}

const RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    answer: {
      type: "string",
      description:
        "Clear, concise markdown response grounded strictly in the workspace JSON with brief calculations and demo-data disclosure.",
    },
    suggestedTasks: {
      type: "array",
      maxItems: 3,
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          campaignId: { type: "string" },
          priority: { type: "string", enum: ["high", "medium", "low"] },
          owner: { type: "string" },
          dueDate: { type: "string" },
          rationale: { type: "string" },
        },
        required: ["title", "campaignId", "priority", "owner", "dueDate", "rationale"],
      },
    },
  },
  required: ["answer", "suggestedTasks"],
};

function extractTextFromInteraction(interaction: Interactions.Interaction): string {
  if (typeof interaction.output_text === "string" && interaction.output_text.trim().length > 0) {
    return interaction.output_text.trim();
  }
  const steps = interaction.steps ?? [];
  const parts: string[] = [];
  for (const step of steps) {
    if (step.type === "model_output" && Array.isArray(step.content)) {
      for (const item of step.content) {
        if (item.type === "text" && typeof item.text === "string") {
          parts.push(item.text);
        }
      }
    }
  }
  return parts.join("\n").trim();
}

function normalizePriority(value: unknown): TaskPriority {
  if (value === "high" || value === "medium" || value === "low") return value;
  return "medium";
}

function parseStructuredOutput(
  rawText: string,
  validCampaignIds: Set<string>,
  defaultCampaignId: string,
): { answer: string; suggestedTasks: SuggestedTaskAction[] } {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as {
      answer?: unknown;
      suggestedTasks?: unknown[];
    };
    if (typeof parsed.answer === "string" && parsed.answer.trim().length > 0) {
      const tasks: SuggestedTaskAction[] = [];
      if (Array.isArray(parsed.suggestedTasks)) {
        for (const item of parsed.suggestedTasks.slice(0, 3)) {
          if (!item || typeof item !== "object") continue;
          const record = item as Record<string, unknown>;
          const title = typeof record["title"] === "string" ? record["title"].trim() : "";
          if (!title) continue;
          const rawCampaignId =
            typeof record["campaignId"] === "string" ? record["campaignId"].trim() : "";
          const campaignId = validCampaignIds.has(rawCampaignId)
            ? rawCampaignId
            : defaultCampaignId;
          tasks.push({
            title,
            campaignId,
            priority: normalizePriority(record["priority"]),
            owner:
              typeof record["owner"] === "string" && record["owner"].trim()
                ? record["owner"].trim()
                : "Growth Team",
            dueDate:
              typeof record["dueDate"] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(record["dueDate"])
                ? record["dueDate"]
                : "2025-12-06",
            rationale: typeof record["rationale"] === "string" ? record["rationale"].trim() : "",
          });
        }
      }
      return { answer: parsed.answer.trim(), suggestedTasks: tasks };
    }
  } catch {
    // Fall back to plain markdown answer if model returned non-JSON text.
  }

  return { answer: rawText.trim(), suggestedTasks: [] };
}

function classifyGeminiError(error: unknown): {
  code: AnalystErrorCode;
  message: string;
  retryable: boolean;
} {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const lower = rawMessage.toLowerCase();
  const status =
    error != null && typeof error === "object" && "status" in error
      ? Number((error as { status?: unknown }).status)
      : undefined;

  if (
    error instanceof Error &&
    (error.name === "AbortError" || lower.includes("aborted") || lower.includes("timeout"))
  ) {
    return {
      code: lower.includes("aborted") && !lower.includes("timeout") ? "ABORTED" : "TIMEOUT",
      message:
        "The AI request timed out before Gemini finished responding. Please retry with a concise follow-up question.",
      retryable: true,
    };
  }

  if (
    status === 401 ||
    status === 403 ||
    lower.includes("api key not valid") ||
    lower.includes("permission_denied") ||
    lower.includes("unauthenticated")
  ) {
    return {
      code: "INVALID_API_KEY",
      message:
        "The configured GEMINI_API_KEY was rejected by the Gemini API. Verify the key on the server and restart.",
      retryable: false,
    };
  }

  if (
    status === 429 ||
    lower.includes("resource_exhausted") ||
    lower.includes("rate limit") ||
    lower.includes("quota")
  ) {
    return {
      code: "RATE_LIMIT",
      message:
        "Gemini API rate limit or quota reached right now. Wait a few seconds and click Retry.",
      retryable: true,
    };
  }

  if (
    status === 503 ||
    status === 500 ||
    lower.includes("unavailable") ||
    lower.includes("overloaded") ||
    lower.includes("high demand")
  ) {
    return {
      code: "HIGH_DEMAND",
      message:
        "Gemini is experiencing temporary high demand. Please click Retry to send your request again.",
      retryable: true,
    };
  }

  if (status === 400 || lower.includes("invalid_argument")) {
    return {
      code: "INVALID_REQUEST",
      message: "The AI request format was rejected by the model API. Try rephrasing your question.",
      retryable: false,
    };
  }

  return {
    code: "UPSTREAM_ERROR",
    message: "Unable to reach the Gemini API right now. Please try again in a moment.",
    retryable: true,
  };
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error("Request timeout exceeded"));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function callModelOnce(
  ai: GoogleGenAI,
  model: string,
  payload: AnalystRequestPayload,
): Promise<string> {
  const interaction = await withTimeout(
    ai.interactions.create({
      model,
      store: false,
      system_instruction: buildSystemInstruction(payload),
      input: buildInteractionSteps(payload),
      generation_config: {
        max_output_tokens: 1_400,
        thinking_level: "low",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: RESPONSE_JSON_SCHEMA,
      },
    }),
    REQUEST_TIMEOUT_MS,
  );

  if (interaction.status === "failed") {
    const errMsg = interaction.errors
      ?.map((e) => e.message)
      .filter(Boolean)
      .join("; ");
    throw new Error(errMsg || "Gemini interaction failed");
  }

  const text = extractTextFromInteraction(interaction);
  if (!text) {
    throw new Error("Empty model response");
  }
  return text;
}

export async function runAiAnalystQuery(
  payload: AnalystRequestPayload,
): Promise<AnalystResponsePayload> {
  const startedAt = Date.now();
  const apiKey = readServerGeminiApiKey();

  if (!apiKey) {
    return {
      ok: false,
      errorCode: "MISSING_API_KEY",
      errorMessage:
        "GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to your server environment variables (or local .env file) and restart the server.",
      retryable: false,
    };
  }

  if (!payload.question.trim()) {
    return {
      ok: false,
      errorCode: "INVALID_REQUEST",
      errorMessage: "Please enter a question for the AI Growth Analyst.",
      retryable: false,
    };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: REQUEST_TIMEOUT_MS - 1_000 },
  });

  const validCampaignIds = new Set(payload.snapshot.campaigns.map((c) => c.id));
  const defaultCampaignId = payload.snapshot.campaigns[0]?.id ?? "campus-passport-league";

  const modelsToTry = [PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL];
  let lastError: unknown;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i]!;
    try {
      const rawText = await callModelOnce(ai, model, payload);
      const parsed = parseStructuredOutput(rawText, validCampaignIds, defaultCampaignId);
      return {
        ok: true,
        answer: parsed.answer,
        modelUsed: model,
        suggestedTasks: parsed.suggestedTasks,
        latencyMs: Date.now() - startedAt,
      };
    } catch (error) {
      lastError = error;
      const classified = classifyGeminiError(error);
      const canFallback =
        i < modelsToTry.length - 1 &&
        (classified.code === "HIGH_DEMAND" || classified.code === "RATE_LIMIT");
      if (!canFallback) {
        return {
          ok: false,
          errorCode: classified.code,
          errorMessage: classified.message,
          retryable: classified.retryable,
        };
      }
    }
  }

  const classified = classifyGeminiError(lastError);
  return {
    ok: false,
    errorCode: classified.code,
    errorMessage: classified.message,
    retryable: classified.retryable,
  };
}
