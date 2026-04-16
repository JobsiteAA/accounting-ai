import { Bell, Check, CheckCheck, Briefcase, FileText, DollarSign, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/formatters";
import { useNotifications, useUnreadCount, useMarkRead, useRealtimeNotifications } from "@/hooks/useNotifications";

const TYPE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  job_created: Briefcase,
  job_status_changed: Briefcase,
  invoice_sent: FileText,
  invoice_paid: FileText,
  invoice_overdue: FileText,
  payroll_processed: DollarSign,
  contractor_assigned: Users,
  system: Bell,
};

const TYPE_COLORS: Record<string, string> = {
  invoice_paid: "text-green-600",
  invoice_overdue: "text-red-500",
  payroll_processed: "text-blue-600",
  job_status_changed: "text-amber-600",
};

export function NotificationPanel() {
  const { data: notifications = [] } = useNotifications();
  const unreadCount = useUnreadCount();
  const markRead = useMarkRead();

  // Wire up realtime push
  useRealtimeNotifications();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-amber-500 text-[10px] font-bold text-white flex items-center justify-center">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80 max-h-[480px] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-3">
          <p className="font-semibold text-sm">Notifications</p>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs gap-1 text-muted-foreground"
              onClick={() => markRead.mutate("all")}
            >
              <CheckCheck className="h-3 w-3" /> Mark all read
            </Button>
          )}
        </div>

        <DropdownMenuSeparator className="m-0" />

        {/* List */}
        <div className="overflow-y-auto flex-1">
          {notifications.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              <Bell className="h-8 w-8 mx-auto mb-2 opacity-30" />
              No notifications yet
            </div>
          ) : (
            notifications.map((n) => {
              const Icon = TYPE_ICONS[n.type] ?? Bell;
              const color = TYPE_COLORS[n.type] ?? "text-muted-foreground";
              return (
                <div
                  key={n.id}
                  className={cn(
                    "flex items-start gap-3 px-4 py-3 hover:bg-muted/50 cursor-pointer transition-colors border-b last:border-0",
                    !n.isRead && "bg-amber-50/50 dark:bg-amber-900/10"
                  )}
                  onClick={() => !n.isRead && markRead.mutate(n.id)}
                >
                  <div className={cn("mt-0.5 shrink-0", color)}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={cn("text-sm leading-tight", !n.isRead && "font-medium")}>
                      {n.title}
                    </p>
                    {n.body && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.body}</p>
                    )}
                    <p className="text-xs text-muted-foreground/60 mt-1">
                      {formatRelativeTime(n.createdAt)}
                    </p>
                  </div>
                  {!n.isRead && (
                    <div className="h-2 w-2 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                  )}
                </div>
              );
            })
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
