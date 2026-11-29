import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  ListTodo,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Trash2,
  User,
} from "lucide-react";

import { ConfirmTaskDialog } from "@/components/confirm-task-dialog";
import { DemoBadge, PageHeader, PageShell } from "@/components/page-header";
import { Pill, SectionCard } from "@/components/section-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { growthActions, useGrowthData } from "@/data/growth-repository";
import { askAiAnalystFn, getAiAnalystStatusFn } from "@/lib/ai-analyst";
import {
  buildEvidenceSignals,
  type AiStatusPayload,
  type AnalystChatTurn,
  type SuggestedTaskAction,
} from "@/lib/ai-context";

export const Route = createFileRoute("/ai-growth-analyst")({
  head: () => ({
    meta: [
      { title: "AI Growth Analyst — RISA Growth Center" },
      {
        name: "description",
        content:
          "Gemini-powered AI Growth Analyst for CampusFest 2025 campaigns, funnel diagnostics, budgets, and recommendations.",
      },
      { property: "og:title", content: "AI Growth Analyst — RISA Growth Center" },
      {
        property: "og:description",
        content:
          "Gemini-powered AI Growth Analyst for CampusFest 2025 campaigns, funnel diagnostics, budgets, and recommendations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AiGrowthAnalyst,
});

interface ChatMessageItem extends AnalystChatTurn {
  id: string;
  modelUsed?: string;
  latencyMs?: number;
  suggestedTasks?: SuggestedTaskAction[];
  createdTaskTitles?: string[];
}

const CHAT_STORAGE_KEY = "risa_ai_analyst_messages_v1";

const recommendedQuestions = [
  "Which campaign has the lowest cost per registration and lowest cost per attendee?",
  "Are we on track to reach our registration and attendance targets?",
  "Should the CampusFest EasyRide reserve be activated right now?",
  "Where is the biggest drop-off in the attendee funnel?",
  "How should we reallocate budget or effort across the five campaigns?",
];

function formatAnswerBlocks(text: string) {
  const lines = text.split(/\r?\n/);
  return lines.map((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={index} className="h-2" />;

    if (trimmed.startsWith("### ") || trimmed.startsWith("## ")) {
      const heading = trimmed.replace(/^#{2,3}\s+/, "");
      return (
        <p key={index} className="mt-2 font-display text-sm font-semibold text-foreground">
          {renderInlineFormatting(heading)}
        </p>
      );
    }

    if (/^[-*•]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      const clean = trimmed.replace(/^([-*•]|\d+\.)\s+/, "");
      return (
        <div key={index} className="flex gap-2 pl-1 text-sm leading-relaxed">
          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
          <span>{renderInlineFormatting(clean)}</span>
        </div>
      );
    }

    return (
      <p key={index} className="text-sm leading-relaxed">
        {renderInlineFormatting(trimmed)}
      </p>
    );
  });
}

function renderInlineFormatting(text: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("`") && token.endsWith("`")) {
      return (
        <code key={idx} className="rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground">
          {token.slice(1, -1)}
        </code>
      );
    }
    return token;
  });
}

function AiGrowthAnalyst() {
  const { snapshot } = useGrowthData();
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorState, setErrorState] = useState<{
    message: string;
    retryable: boolean;
    failedQuestion: string;
  } | null>(null);
  const [aiStatus, setAiStatus] = useState<AiStatusPayload | null>(null);
  const [pendingTaskDraft, setPendingTaskDraft] = useState<{
    draft: SuggestedTaskAction;
    messageId?: string;
  } | null>(null);
  const [taskCreatedBanner, setTaskCreatedBanner] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const evidenceSignals = useMemo(() => buildEvidenceSignals(snapshot), [snapshot]);

  useEffect(() => {
    let active = true;
    getAiAnalystStatusFn()
      .then((status) => {
        if (active) setAiStatus(status);
      })
      .catch(() => {
        if (active) {
          setAiStatus({
            configured: false,
            primaryModel: "gemini-3.8-flash",
            fallbackModel: "gemini-3.5-flash-lite",
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(CHAT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessageItem[];
        if (Array.isArray(parsed)) {
          setMessages(parsed);
        }
      }
    } catch {
      // Ignore malformed stored chat history.
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-24)));
    } catch {
      // Ignore storage errors.
    }
  }, [messages]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, isLoading]);

  const submitQuestion = async (rawQuestion: string, isRetry = false) => {
    const question = rawQuestion.trim();
    if (!question || inFlightRef.current) return;

    inFlightRef.current = true;
    setIsLoading(true);
    setErrorState(null);

    const historyForRequest: AnalystChatTurn[] = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    if (!isRetry) {
      const userMsg: ChatMessageItem = {
        id: `u-${Date.now()}`,
        role: "user",
        content: question,
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
    }

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await askAiAnalystFn({
        data: {
          question,
          history: historyForRequest,
          snapshot,
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        setErrorState({
          message: response.errorMessage,
          retryable: response.retryable,
          failedQuestion: question,
        });
        return;
      }

      const assistantMsg: ChatMessageItem = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: response.answer,
        modelUsed: response.modelUsed,
        latencyMs: response.latencyMs,
        suggestedTasks: response.suggestedTasks,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setErrorState({
        message: isAbort
          ? "Request cancelled before completion."
          : "Network or server error while contacting the AI Growth Analyst. Please retry.",
        retryable: true,
        failedQuestion: question,
      });
    } finally {
      inFlightRef.current = false;
      abortRef.current = null;
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleClearChat = () => {
    if (isLoading) return;
    setMessages([]);
    setErrorState(null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(CHAT_STORAGE_KEY);
    }
  };

  const handleConfirmCreateTask = (taskInput: {
    title: string;
    campaignId: string;
    owner: string;
    dueDate: string;
    priority: "high" | "medium" | "low";
    notes: string;
  }) => {
    growthActions.createTask({
      ...taskInput,
      status: "todo",
      source: "ai-recommendation",
    });

    if (pendingTaskDraft?.messageId) {
      const targetMsgId = pendingTaskDraft.messageId;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === targetMsgId
            ? {
                ...m,
                createdTaskTitles: [...(m.createdTaskTitles ?? []), taskInput.title],
              }
            : m,
        ),
      );
    }

    setTaskCreatedBanner(`Task added: "${taskInput.title}"`);
    setPendingTaskDraft(null);
  };

  return (
    <PageShell>
      <PageHeader
        eyebrow="Assistant"
        title="AI Growth Analyst"
        description="Grounded in live workspace metrics, campaign budgets, funnel drop-offs, and EasyRide demand."
      >
        <DemoBadge />
        {aiStatus === null ? (
          <Pill tone="neutral">Checking Gemini status…</Pill>
        ) : aiStatus.configured ? (
          <Pill tone="primary">Connected · {aiStatus.primaryModel}</Pill>
        ) : (
          <Pill tone="warning">GEMINI_API_KEY needed on server</Pill>
        )}
      </PageHeader>

      {aiStatus && !aiStatus.configured && (
        <Alert>
          <AlertCircle className="size-4" />
          <AlertTitle>Server API key not configured</AlertTitle>
          <AlertDescription>
            Live Gemini Q&amp;A requires <code>GEMINI_API_KEY</code> in your server environment (for
            example in <code>.env</code> locally). Deterministic metric signals on the right remain
            available, and once <code>GEMINI_API_KEY</code> is set, restart the server to query{" "}
            <code>{aiStatus.primaryModel}</code>.
          </AlertDescription>
        </Alert>
      )}

      {taskCreatedBanner && (
        <Alert>
          <CheckCircle2 className="size-4 text-primary" />
          <AlertTitle>Campaign task saved</AlertTitle>
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>{taskCreatedBanner}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setTaskCreatedBanner(null)}
            >
              Dismiss
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <SectionCard
          title="Analyst conversation"
          description="Follow-up questions remember recent turns and always recalculate from your current campaign state"
          action={
            messages.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClearChat}
                disabled={isLoading}
              >
                <Trash2 className="size-3.5" />
                Clear
              </Button>
            )
          }
        >
          <div className="flex max-h-[520px] min-h-[320px] flex-col gap-4 overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/35 px-6 py-10 text-center">
                <span className="flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Sparkles className="size-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-card-foreground">
                  Ask about CampusFest 2025 growth performance
                </p>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">
                  Answers use your current campaigns, budgets, Day 1/Day 2 deduplicated attendees,
                  and EasyRide route reservations—clearly marked as synthetic demo data.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {recommendedQuestions.slice(0, 3).map((q) => (
                    <Button
                      key={q}
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isLoading}
                      onClick={() => void submitQuestion(q)}
                      className="h-auto whitespace-normal py-1.5 text-left text-xs"
                    >
                      {q}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={
                    msg.role === "user"
                      ? "ml-auto max-w-[85%] rounded-xl bg-primary px-4 py-3 text-sm text-primary-foreground"
                      : "mr-auto w-full max-w-[95%] rounded-xl border bg-muted/30 px-4 py-3.5 text-card-foreground"
                  }
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-xs opacity-80">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      {msg.role === "user" ? (
                        <>
                          <User className="size-3.5" />
                          You
                        </>
                      ) : (
                        <>
                          <Bot className="size-3.5 text-primary" />
                          AI Growth Analyst
                        </>
                      )}
                    </span>
                    {msg.modelUsed && (
                      <span className="tabular-nums text-[11px] text-muted-foreground">
                        {msg.modelUsed}
                        {msg.latencyMs ? ` · ${(msg.latencyMs / 1000).toFixed(1)}s` : ""}
                      </span>
                    )}
                  </div>

                  {msg.role === "user" ? (
                    <p className="text-sm leading-relaxed">{msg.content}</p>
                  ) : (
                    <div className="space-y-1.5 text-card-foreground">
                      {formatAnswerBlocks(msg.content)}
                    </div>
                  )}

                  {msg.suggestedTasks && msg.suggestedTasks.length > 0 && (
                    <div className="mt-3 space-y-2 border-t pt-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Recommended actions (confirm before creating)
                      </p>
                      {msg.suggestedTasks.map((task, idx) => {
                        const alreadyCreated = msg.createdTaskTitles?.includes(task.title);
                        const campaignName =
                          snapshot.campaigns.find((c) => c.id === task.campaignId)?.name ??
                          task.campaignId;
                        return (
                          <div
                            key={`${msg.id}-task-${idx}`}
                            className="flex flex-col gap-2 rounded-lg border bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-card-foreground">
                                {task.title}
                              </p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {campaignName} · Owner: {task.owner} · Due {task.dueDate}
                              </p>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant={alreadyCreated ? "secondary" : "outline"}
                              disabled={Boolean(alreadyCreated)}
                              onClick={() =>
                                setPendingTaskDraft({ draft: task, messageId: msg.id })
                              }
                              className="shrink-0"
                            >
                              <ListTodo className="size-3.5" />
                              {alreadyCreated ? "Added" : "Convert to task"}
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))
            )}

            {isLoading && (
              <div className="mr-auto flex items-center gap-2.5 rounded-xl border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin text-primary" />
                <span>Analyzing live CampusFest metrics with Gemini…</span>
              </div>
            )}

            {errorState && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertTitle>Analyst request failed</AlertTitle>
                <AlertDescription className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <span>{errorState.message}</span>
                  {errorState.retryable && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isLoading}
                      onClick={() => void submitQuestion(errorState.failedQuestion, true)}
                      className="shrink-0 bg-background text-foreground"
                    >
                      <RotateCcw className="size-3.5" />
                      Retry
                    </Button>
                  )}
                </AlertDescription>
              </Alert>
            )}

            <div ref={scrollEndRef} />
          </div>

          <form
            className="mt-4 flex gap-2 border-t pt-4"
            onSubmit={(event) => {
              event.preventDefault();
              void submitQuestion(input);
            }}
          >
            <Input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              disabled={isLoading}
              aria-label="Ask the AI Growth Analyst"
              placeholder="Ask about CPA, funnel drop-off, EasyRide activation, or budget shifts…"
            />
            {isLoading ? (
              <Button type="button" variant="outline" onClick={handleCancel}>
                <Square className="size-4" />
                Stop
              </Button>
            ) : (
              <Button type="submit" disabled={!input.trim()}>
                <Send className="size-4" />
                Ask
              </Button>
            )}
          </form>
        </SectionCard>

        <div className="space-y-6">
          <SectionCard
            title="Live metric signals"
            description="Evidence-based recommendations computed directly from your workspace"
          >
            <div className="space-y-3">
              {evidenceSignals.map((signal) => (
                <div key={signal.id} className="rounded-lg border bg-muted/25 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-card-foreground">{signal.title}</p>
                    <Pill tone={signal.category === "efficiency-risk" ? "warning" : "primary"}>
                      {signal.metricBadge}
                    </Pill>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {signal.detail}
                  </p>
                  <div className="mt-2.5 flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setPendingTaskDraft({ draft: signal.suggestedTask })}
                    >
                      <ListTodo className="size-3.5" />
                      Create task
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Quick prompts" description="Click any question to run it">
            <ul className="space-y-2">
              {recommendedQuestions.map((question) => (
                <li key={question}>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => void submitQuestion(question)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2.5 text-left text-sm text-card-foreground transition-colors hover:bg-accent disabled:opacity-50"
                  >
                    <span>{question}</span>
                    <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" />
                  </button>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>
      </div>

      <ConfirmTaskDialog
        open={Boolean(pendingTaskDraft)}
        onOpenChange={(open) => {
          if (!open) setPendingTaskDraft(null);
        }}
        draft={pendingTaskDraft?.draft ?? null}
        campaigns={snapshot.campaigns}
        onConfirm={handleConfirmCreateTask}
      />
    </PageShell>
  );
}
