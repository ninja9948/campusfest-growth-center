import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed bg-muted/40 px-6 py-10 text-center">
      <span className="flex size-10 items-center justify-center rounded-full bg-card text-muted-foreground shadow-card">
        <Icon className="size-5" />
      </span>
      <p className="mt-3 text-sm font-semibold text-card-foreground">{title}</p>
      <div className="mt-1 max-w-md text-sm text-muted-foreground">{children}</div>
    </div>
  );
}
