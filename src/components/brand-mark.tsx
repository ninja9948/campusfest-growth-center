import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden="true">
      <rect width="32" height="32" rx="8" className="fill-sidebar-primary" />
      <rect x="7" y="17" width="4.5" height="8" rx="1.5" className="fill-sidebar-primary-foreground" />
      <rect x="13.75" y="12" width="4.5" height="13" rx="1.5" className="fill-sidebar-primary-foreground" />
      <rect x="20.5" y="7" width="4.5" height="18" rx="1.5" className="fill-sidebar-primary-foreground" />
    </svg>
  );
}
