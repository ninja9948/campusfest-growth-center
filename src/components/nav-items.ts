import { LayoutDashboard, Megaphone, Settings, Sparkles, Users, type LucideIcon } from "lucide-react";

export interface NavItem {
  title: string;
  to: "/" | "/campaigns" | "/audience" | "/ai-growth-analyst" | "/settings";
  icon: LucideIcon;
}

export const navItems: NavItem[] = [
  { title: "Overview", to: "/", icon: LayoutDashboard },
  { title: "Campaigns", to: "/campaigns", icon: Megaphone },
  { title: "Audience", to: "/audience", icon: Users },
  { title: "AI Growth Analyst", to: "/ai-growth-analyst", icon: Sparkles },
  { title: "Settings", to: "/settings", icon: Settings },
];
