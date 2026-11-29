import { Flag, ListTodo, Rocket, ShieldCheck, Wallet, type LucideIcon } from "lucide-react";

import { useGrowthData } from "@/data/growth-repository";
import type { ActivityItem } from "@/data/types";

const icons: Record<ActivityItem["kind"], LucideIcon> = {
  launch: Rocket,
  budget: Wallet,
  milestone: Flag,
  review: ShieldCheck,
  task: ListTodo,
};

export function RecentActivity() {
  const { snapshot } = useGrowthData();
  const nameOf = (id: string) => snapshot.campaigns.find((c) => c.id === id)?.name ?? "Campaign";

  return (
    <ul className="divide-y">
      {snapshot.activity.map((item) => {
        const Icon = icons[item.kind];
        return (
          <li key={item.id} className="flex gap-3 py-3.5 first:pt-0 last:pb-0">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-info-soft text-info">
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-card-foreground">{item.title}</p>
              <p className="text-sm text-muted-foreground">{item.detail}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {nameOf(item.campaignId)} · {item.when}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
