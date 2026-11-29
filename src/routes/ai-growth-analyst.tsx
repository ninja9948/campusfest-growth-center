import { createFileRoute } from "@tanstack/react-router";
import { Send, Sparkles } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader, PageShell } from "@/components/page-header";
import { Pill, SectionCard } from "@/components/section-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/ai-growth-analyst")({
  head: () => ({
    meta: [
      { title: "AI Growth Analyst — RISA Growth Center" },
      { name: "description", content: "Planned AI assistant for CampusFest 2025 growth questions. Not connected in this demo." },
      { property: "og:title", content: "AI Growth Analyst — RISA Growth Center" },
      { property: "og:description", content: "Planned AI assistant for CampusFest 2025 growth questions. Not connected in this demo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AiGrowthAnalyst,
});

const plannedQuestions = [
  "Which campaign has the lowest cost per registration?",
  "Are we on track to reach the registration target?",
  "Should the EasyRide reserve be released?",
  "Where is the biggest drop-off in the funnel?",
];

function AiGrowthAnalyst() {
  return (
    <PageShell>
      <PageHeader
        eyebrow="Assistant"
        title="AI Growth Analyst"
        description="Ask questions about registrations, campaigns and budgets in plain language."
      >
        <Pill tone="neutral">Not connected</Pill>
      </PageHeader>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <SectionCard title="Conversation" description="The assistant is not available in this version">
          <EmptyState icon={Sparkles} title="The AI analyst is not connected yet">
            No AI model is linked to this workspace, so questions cannot be answered here. This
            screen shows where the assistant will live.
          </EmptyState>
          <form className="mt-5 flex gap-2" onSubmit={(event) => event.preventDefault()}>
            <Input
              disabled
              aria-label="Ask the AI Growth Analyst"
              placeholder="Asking questions is unavailable until the assistant is connected"
            />
            <Button type="submit" disabled>
              <Send className="size-4" />
              Ask
            </Button>
          </form>
        </SectionCard>

        <SectionCard title="Planned questions" description="Examples of what it is meant to answer">
          <ul className="space-y-2">
            {plannedQuestions.map((question) => (
              <li
                key={question}
                className="rounded-lg border bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground"
              >
                {question}
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </PageShell>
  );
}
