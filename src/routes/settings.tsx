import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Download, RotateCcw, Save } from "lucide-react";

import { DemoBadge, PageHeader, PageShell } from "@/components/page-header";
import { Pill, SectionCard } from "@/components/section-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCount, formatINR } from "@/data/format";
import { growthActions, useGrowthData } from "@/data/growth-repository";
import type { ScenarioKey } from "@/data/types";
import { getAiAnalystStatusFn } from "@/lib/ai-analyst";
import type { AiStatusPayload } from "@/lib/ai-context";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — RISA Growth Center" },
      {
        name: "description",
        content:
          "Configure CampusFest 2025 event settings, Base/Stretch targets, persistence export/reset, and AI Growth Analyst connection status.",
      },
      { property: "og:title", content: "Settings — RISA Growth Center" },
      {
        property: "og:description",
        content:
          "Configure CampusFest 2025 event settings, Base/Stretch targets, persistence export/reset, and AI Growth Analyst connection status.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-right text-sm font-medium tabular-nums text-card-foreground">
        {children}
      </dd>
    </div>
  );
}

function SettingsPage() {
  const { snapshot, metrics } = useGrowthData();
  const { event, plan, stretchPlan, activeScenario } = snapshot;

  const [productName, setProductName] = useState(event.productName);
  const [eventName, setEventName] = useState(event.eventName);
  const [city, setCity] = useState(event.city);

  const [baseReach, setBaseReach] = useState(String(plan.uniqueReach));
  const [baseRegs, setBaseRegs] = useState(String(plan.registrations));
  const [baseAtt, setBaseAtt] = useState(String(plan.actualUniqueAttendees));

  const [stretchReach, setStretchReach] = useState(String(stretchPlan.uniqueReach));
  const [stretchRegs, setStretchRegs] = useState(String(stretchPlan.registrations));
  const [stretchAtt, setStretchAtt] = useState(String(stretchPlan.actualUniqueAttendees));
  const [stretchBudget, setStretchBudget] = useState(String(stretchPlan.budget));

  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [aiStatus, setAiStatus] = useState<AiStatusPayload | null>(null);

  useEffect(() => {
    setProductName(event.productName);
    setEventName(event.eventName);
    setCity(event.city);
  }, [event.productName, event.eventName, event.city]);

  useEffect(() => {
    setBaseReach(String(plan.uniqueReach));
    setBaseRegs(String(plan.registrations));
    setBaseAtt(String(plan.actualUniqueAttendees));
    setStretchReach(String(stretchPlan.uniqueReach));
    setStretchRegs(String(stretchPlan.registrations));
    setStretchAtt(String(stretchPlan.actualUniqueAttendees));
    setStretchBudget(String(stretchPlan.budget));
  }, [plan, stretchPlan]);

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

  const parsePositive = (val: string, fallback: number) => {
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : fallback;
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    growthActions.updateEventInfo({
      productName: productName.trim() || "RISA Growth Center",
      eventName: eventName.trim() || "CampusFest 2025",
      city: city.trim() || "Bengaluru",
    });
    setSavedNotice("Workspace details saved and persisted.");
  };

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    growthActions.updatePlans({
      plan: {
        uniqueReach: parsePositive(baseReach, plan.uniqueReach),
        registrations: parsePositive(baseRegs, plan.registrations),
        actualUniqueAttendees: parsePositive(baseAtt, plan.actualUniqueAttendees),
      },
      stretchPlan: {
        uniqueReach: parsePositive(stretchReach, stretchPlan.uniqueReach),
        registrations: parsePositive(stretchRegs, stretchPlan.registrations),
        actualUniqueAttendees: parsePositive(stretchAtt, stretchPlan.actualUniqueAttendees),
        budget: parsePositive(stretchBudget, stretchPlan.budget),
      },
    });
    setSavedNotice("Planning targets saved and persisted.");
  };

  const handleExportSnapshot = () => {
    if (typeof window === "undefined") return;
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "campusfest-2025-growth-snapshot.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleResetBaseline = () => {
    growthActions.resetDemoData();
    setSavedNotice("Workspace reset to initial CampusFest 2025 baseline assumptions.");
  };

  return (
    <PageShell>
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Manage event metadata, Base vs Stretch planning targets, local persistence, and AI analyst status."
      >
        <DemoBadge />
      </PageHeader>

      {savedNotice && (
        <Alert>
          <CheckCircle2 className="size-4 text-primary" />
          <AlertTitle>Updated</AlertTitle>
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>{savedNotice}</span>
            <Button type="button" variant="ghost" size="sm" onClick={() => setSavedNotice(null)}>
              Dismiss
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <SectionCard title="Event & workspace" description="Displayed in navigation and reports">
          <form onSubmit={handleSaveEvent} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="set-product">Workspace name</Label>
              <Input
                id="set-product"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="set-event">Event name</Label>
                <Input
                  id="set-event"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="set-city">City</Label>
                <Input
                  id="set-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm">
                <Save className="size-4" />
                Save event details
              </Button>
            </div>
          </form>
        </SectionCard>

        <SectionCard
          title="Connections & persistence"
          description="Live status of data persistence and AI integration"
        >
          <dl className="divide-y">
            <Row label="Data mode">
              <Pill tone="warning">Synthetic demo data</Pill>
            </Row>
            <Row label="Persistence">
              <Pill tone="primary">Browser localStorage (active)</Pill>
            </Row>
            <Row label="AI Growth Analyst">
              {aiStatus === null ? (
                <Pill>Checking…</Pill>
              ) : aiStatus.configured ? (
                <Pill tone="primary">Connected · {aiStatus.primaryModel}</Pill>
              ) : (
                <Pill tone="warning">Server GEMINI_API_KEY not set</Pill>
              )}
            </Row>
            <Row label="Current total campaign budget">{formatINR(metrics.totalBudget)}</Row>
            <Row label="Active scenario target">
              {activeScenario === "stretch"
                ? `Stretch (${formatCount(stretchPlan.registrations)} reg / ${formatCount(stretchPlan.actualUniqueAttendees)} att)`
                : `Base (${formatCount(plan.registrations)} reg / ${formatCount(plan.actualUniqueAttendees)} att)`}
            </Row>
          </dl>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4">
            <Button type="button" variant="outline" size="sm" onClick={handleExportSnapshot}>
              <Download className="size-4" />
              Export JSON
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="outline" size="sm">
                  <RotateCcw className="size-4" />
                  Reset to baseline
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset workspace to demo baseline?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This restores the original five CampusFest 2025 campaigns, Base/Stretch targets,
                    and default tasks, overwriting your local edits.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleResetBaseline}>
                    Reset workspace
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Planning assumptions (Base Case & Stretch Case)"
        description="Edit scenario targets used by KPI benchmarks, Target vs Actual bars, and the AI Growth Analyst"
      >
        <form onSubmit={handleSaveTargets} className="space-y-5">
          <div className="max-w-xs space-y-1.5">
            <Label htmlFor="set-scenario">Active dashboard scenario</Label>
            <Select
              value={activeScenario}
              onValueChange={(value) => growthActions.setScenario(value as ScenarioKey)}
            >
              <SelectTrigger id="set-scenario">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="base">Base Case (100k reach / 8k reg / 6k att)</SelectItem>
                <SelectItem value="stretch">
                  Stretch Case (125k reach / 10k reg / 8k att)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-3 rounded-lg border p-4">
              <p className="text-sm font-semibold text-card-foreground">Base Case targets</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label htmlFor="base-reach" className="text-xs">
                    Unique reach
                  </Label>
                  <Input
                    id="base-reach"
                    type="number"
                    min={0}
                    value={baseReach}
                    onChange={(e) => setBaseReach(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="base-regs" className="text-xs">
                    Registrations
                  </Label>
                  <Input
                    id="base-regs"
                    type="number"
                    min={0}
                    value={baseRegs}
                    onChange={(e) => setBaseRegs(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="base-att" className="text-xs">
                    Unique attendees
                  </Label>
                  <Input
                    id="base-att"
                    type="number"
                    min={0}
                    value={baseAtt}
                    onChange={(e) => setBaseAtt(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 rounded-lg border p-4">
              <p className="text-sm font-semibold text-card-foreground">Stretch Case targets</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="space-y-1">
                  <Label htmlFor="stretch-reach" className="text-xs">
                    Unique reach
                  </Label>
                  <Input
                    id="stretch-reach"
                    type="number"
                    min={0}
                    value={stretchReach}
                    onChange={(e) => setStretchReach(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="stretch-regs" className="text-xs">
                    Registrations
                  </Label>
                  <Input
                    id="stretch-regs"
                    type="number"
                    min={0}
                    value={stretchRegs}
                    onChange={(e) => setStretchRegs(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="stretch-att" className="text-xs">
                    Unique attendees
                  </Label>
                  <Input
                    id="stretch-att"
                    type="number"
                    min={0}
                    value={stretchAtt}
                    onChange={(e) => setStretchAtt(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="stretch-budget" className="text-xs">
                    Budget (₹)
                  </Label>
                  <Input
                    id="stretch-budget"
                    type="number"
                    min={0}
                    value={stretchBudget}
                    onChange={(e) => setStretchBudget(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit">
              <Save className="size-4" />
              Save targets
            </Button>
          </div>
        </form>
      </SectionCard>
    </PageShell>
  );
}
