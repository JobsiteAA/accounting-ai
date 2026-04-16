import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Briefcase, Users, FileText, DollarSign,
  BarChart3, Bot, ChevronLeft, ChevronRight, Building2, FileCheck,
  Receipt,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/button";

const navItems = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/jobs", icon: Briefcase, label: "Jobs" },
  { to: "/contractors", icon: Users, label: "Contractors" },
  { to: "/invoicing", icon: FileText, label: "AR / Invoicing" },
  { to: "/ap", icon: Receipt, label: "AP / Bills" },
  { to: "/waivers", icon: FileCheck, label: "Lien Waivers" },
  { to: "/payroll", icon: DollarSign, label: "Payroll" },
  { to: "/reports", icon: BarChart3, label: "Reports" },
  { to: "/ai", icon: Bot, label: "AI Assistant" },
];

export function Sidebar() {
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const location = useLocation();

  return (
    <aside
      className={cn(
        "hidden md:flex flex-col h-screen bg-slate-900 text-white transition-all duration-300 relative shrink-0",
        collapsed ? "w-16" : "w-60"
      )}
    >
      {/* Logo */}
      <div className={cn("flex items-center gap-3 px-4 py-5 border-b border-slate-700", collapsed && "justify-center px-2")}>
        <Building2 className="h-7 w-7 text-amber-400 shrink-0" />
        {!collapsed && (
          <div>
            <p className="font-bold text-sm leading-tight">JobSite Admin</p>
            <p className="text-xs text-slate-400">Accounting Platform</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 space-y-1 px-2 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => {
          const isActive = to === "/" ? location.pathname === "/" : location.pathname.startsWith(to);
          return (
            <NavLink
              key={to}
              to={to}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                isActive
                  ? "bg-amber-500/20 text-amber-400 font-medium"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white",
                collapsed && "justify-center px-2"
              )}
              title={collapsed ? label : undefined}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Collapse toggle */}
      <div className="border-t border-slate-700 p-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="w-full text-slate-400 hover:text-white hover:bg-slate-800"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>
    </aside>
  );
}
