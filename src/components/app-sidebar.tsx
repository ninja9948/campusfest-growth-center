import { Link, useRouterState } from "@tanstack/react-router";
import { FlaskConical } from "lucide-react";

import { BrandMark } from "@/components/brand-mark";
import { navItems } from "@/components/nav-items";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useGrowthData } from "@/data/growth-repository";

export function AppSidebar() {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { snapshot } = useGrowthData();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 py-4">
        <div className="flex items-center gap-3">
          <BrandMark className="shrink-0" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold text-sidebar-accent-foreground">
                {snapshot.event.productName}
              </p>
              <p className="truncate text-xs text-sidebar-foreground/70">
                {snapshot.event.eventName} · {snapshot.event.city}
              </p>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/50">Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const active = pathname === item.to;
                return (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={item.title}
                      className="h-9 data-[active=true]:font-medium"
                    >
                      <Link to={item.to} onClick={() => setOpenMobile(false)}>
                        <item.icon className={active ? "text-sidebar-primary" : undefined} />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {!collapsed && (
        <SidebarFooter className="p-3">
          <div className="rounded-lg border border-sidebar-border bg-sidebar-accent/60 p-3">
            <p className="flex items-center gap-2 text-xs font-medium text-sidebar-accent-foreground">
              <FlaskConical className="size-3.5 text-sidebar-primary" />
              Demo workspace
            </p>
            <p className="mt-1 text-xs leading-relaxed text-sidebar-foreground/70">
              Synthetic planning figures with persisted edits &amp; Gemini AI analyst.
            </p>
          </div>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
